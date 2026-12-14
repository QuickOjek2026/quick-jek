<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use App\Models\ChatMessage;
use App\Models\MapPoint;
use App\Models\Order;
use App\Models\Promo;
use App\Models\ServiceSetting;
use App\Models\SupportTicket;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\MediaStorageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class QuickJekApiController extends Controller
{
    private function resolveUser(Request $request): ?User
    {
        $token = $request->bearerToken() ?? $request->header('X-Api-Token');
        if ($token) {
            return User::where('api_token', $token)->first();
        }
        return null;
    }

    private function haversineKm(?float $lat1, ?float $lng1, ?float $lat2, ?float $lng2): float
    {
        if ($lat1 === null || $lng1 === null || $lat2 === null || $lng2 === null) {
            return 9999.0;
        }
        $earthRadius = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        return 2 * $earthRadius * asin(min(1, sqrt($a)));
    }

    private function hasActiveTrip(User $driver): bool
    {
        return Order::where('driver_id', $driver->id)
            ->whereIn('status', ['accepted', 'arrived_pickup', 'in_progress'])
            ->exists();
    }

    private function checkDriverSession(User $driver): ?\Illuminate\Http\JsonResponse
    {
        if ($driver->role !== 'driver') {
            return null;
        }
        if ($driver->driver_session_expires_at && now()->greaterThanOrEqualTo($driver->driver_session_expires_at)) {
            if (! $this->hasActiveTrip($driver)) {
                $driver->api_token = null;
                $driver->is_online = false;
                $driver->save();
                return response()->json([
                    'message' => 'Sesi login 3 jam telah berakhir. Silakan login kembali.',
                    'session_expired' => true,
                ], 401);
            }
        }
        return null;
    }

    private function getOrderOfferTimeoutMinutes(): int
    {
        $val = (int) AppSetting::getValue('order_offer_timeout_minutes', '5');
        return max(1, min(60, $val > 0 ? $val : 5));
    }

    private function getDriverNoChatCancelMinutes(): int
    {
        return max(0, min(60, (int) AppSetting::getValue('driver_no_chat_cancel_minutes', '5')));
    }

    private function getMaxDriverPhotoKb(): int
    {
        $kb = (int) AppSetting::getValue('max_driver_photo_kb', '1024');
        return max(100, min(10240, $kb > 0 ? $kb : 1024));
    }

    private function checkNoChatAutoCancel(): void
    {
        $limitMins = $this->getDriverNoChatCancelMinutes();
        if ($limitMins <= 0) {
            return;
        }
        $cutoff = now()->subMinutes($limitMins);
        $stale = Order::where('status', 'accepted')
            ->whereNull('driver_first_chat_at')
            ->whereNotNull('accepted_at')
            ->where('accepted_at', '<=', $cutoff)
            ->get();

        foreach ($stale as $ord) {
            $ord->status = 'cancelled';
            $ord->cancel_reason = "Otomatis dibatalkan: driver tidak mengirim chat awal dalam {$limitMins} menit.";
            $ord->save();

            if ($ord->payment_method === 'QuickPay' && $ord->customer_id) {
                $cust = User::find($ord->customer_id);
                if ($cust) {
                    $cust->wallet_balance += $ord->fare;
                    $cust->save();
                    WalletTransaction::record($cust, 'credit', $ord->fare, "Refund Auto-Cancel (Driver Tanpa Chat) #{$ord->order_code}", $ord->id);
                }
            }
        }
    }

    private function calculateOrderCommission(Order $order): int
    {
        $setting = ServiceSetting::where('service_key', $order->service_type)->first();
        $percent = $setting?->commission_percent ?? ($order->service_type === 'mobil' ? 20 : 15);
        return (int) round(($order->fare ?? 0) * ($percent / 100));
    }

    /**
     * Dispatch Algorithm:
     * 1. Prioritize online, approved, active, idle drivers.
     * 2. If payment_method === 'Tunai' (Cash), only drivers with wallet_balance >= required commission are eligible.
     * 3. For Ojek Motor / Ojek Mobil: nearest driver to passenger pickup location.
     * 4. For Paket & Makanan: nearest driver to package/food pickup location.
     * 5. Sequential offer with Admin-configured global timeout rotation to next driver.
     */
    private function assignNextDriver(Order $order): void
    {
        if ($order->status !== 'searching') {
            return;
        }

        $rejected = is_array($order->rejected_driver_ids) ? $order->rejected_driver_ids : [];
        $busyDriverIds = Order::whereIn('status', ['accepted', 'arrived_pickup', 'in_progress'])
            ->whereNotNull('driver_id')
            ->pluck('driver_id')
            ->all();

        $isCash = strcasecmp((string) $order->payment_method, 'Tunai') === 0;
        $requiredCommission = $isCash ? $this->calculateOrderCommission($order) : 0;

        $candidatesQuery = User::where('role', 'driver')
            ->where('is_active', true)
            ->where('driver_status', 'approved')
            ->where('is_online', true)
            ->whereNotIn('id', array_merge($rejected, $busyDriverIds));

        if ($isCash && $requiredCommission > 0) {
            $candidatesQuery->where('wallet_balance', '>=', $requiredCommission);
        }

        if ($order->service_type === 'mobil') {
            $candidatesQuery->where('vehicle_type', 'like', '%Mobil%');
        } elseif ($order->service_type === 'motor') {
            $candidatesQuery->where(function ($q) {
                $q->where('vehicle_type', 'like', '%Motor%')
                  ->orWhereNull('vehicle_type');
            });
        }

        $candidates = $candidatesQuery->get();

        // If all online drivers already skipped/timed out, reset cycle so order stays dispatchable
        if ($candidates->isEmpty() && ! empty($rejected)) {
            $order->rejected_driver_ids = [];
            $resetQuery = User::where('role', 'driver')
                ->where('is_active', true)
                ->where('driver_status', 'approved')
                ->where('is_online', true)
                ->whereNotIn('id', $busyDriverIds);
            if ($isCash && $requiredCommission > 0) {
                $resetQuery->where('wallet_balance', '>=', $requiredCommission);
            }
            $candidates = $resetQuery->get();
        }

        if ($candidates->isEmpty()) {
            $order->offered_driver_id = null;
            $order->offer_expires_at = null;
            $order->save();
            return;
        }

        $ranked = $candidates->sortBy(function (User $drv) use ($order) {
            return $this->haversineKm(
                $drv->current_lat,
                $drv->current_lng,
                $order->pickup_lat,
                $order->pickup_lng
            );
        })->values();

        $bestDriver = $ranked->first();
        $order->offered_driver_id = $bestDriver->id;
        $order->offer_expires_at = now()->addMinutes($this->getOrderOfferTimeoutMinutes());
        $order->save();
    }

    private function rotateExpiredOffers(): void
    {
        $expired = Order::where('status', 'searching')
            ->where(function ($q) {
                $q->whereNull('offered_driver_id')
                  ->orWhere('offer_expires_at', '<=', now());
            })
            ->get();

        foreach ($expired as $order) {
            if ($order->offered_driver_id && $order->offer_expires_at && now()->greaterThanOrEqualTo($order->offer_expires_at)) {
                $rejected = is_array($order->rejected_driver_ids) ? $order->rejected_driver_ids : [];
                if (! in_array($order->offered_driver_id, $rejected)) {
                    $rejected[] = $order->offered_driver_id;
                }
                $order->rejected_driver_ids = $rejected;
            }
            $this->assignNextDriver($order);
        }
    }

    public function login(Request $request)
    {
        $request->validate([
            'identifier' => 'required|string',
            'password' => 'required|string',
            'role' => 'required|in:customer,driver,admin,superadmin',
        ]);

        $identifier = trim($request->identifier);
        $userQuery = User::where(function ($q) use ($identifier) {
            $q->where('email', $identifier)->orWhere('phone', $identifier);
        });
        if ($request->role === 'admin') {
            $userQuery->whereIn('role', ['admin', 'superadmin']);
        } else {
            $userQuery->where('role', $request->role);
        }
        $user = $userQuery->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Email/HP atau password tidak sesuai.'], 401);
        }

        if ($user->driver_status === 'pending') {
            return response()->json(['message' => 'Akun Anda masih menunggu persetujuan (ACC) dari Admin.'], 403);
        }

        if ($user->driver_status === 'rejected') {
            return response()->json(['message' => 'Pendaftaran akun Anda ditolak oleh Admin.'], 403);
        }

        if (! $user->is_active) {
            return response()->json(['message' => 'Akun Anda sedang nonaktif.'], 403);
        }

        $user->api_token = Str::random(60);
        if ($user->role === 'driver') {
            $user->driver_session_expires_at = now()->addHours(3);
        }
        $user->save();

        return response()->json([
            'token' => $user->api_token,
            'user' => $user,
            'session_expires_at' => $user->driver_session_expires_at?->toIso8601String(),
        ]);
    }

    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email',
            'phone' => 'required|string|max:30',
            'password' => 'required|string|min:6',
            'role' => 'required|in:customer,driver',
            'nik' => $request->role === 'driver' ? 'required|string|min:8|max:32' : 'nullable|string|max:32',
        ]);

        $email = strtolower(trim($request->email));
        $phone = trim($request->phone);

        // #17: Email & Phone unique per role (same email/phone allowed for DIFFERENT roles)
        if (User::where('role', $request->role)->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json(['message' => 'Email ini sudah terdaftar pada role yang sama.'], 422);
        }
        if (User::where('role', $request->role)->where('phone', $phone)->exists()) {
            return response()->json(['message' => 'Nomor HP ini sudah terdaftar pada role yang sama.'], 422);
        }

        // #14: Validate driver photo max size (Admin-configured KB, default 1024 KB = 1 MB)
        $maxKb = $this->getMaxDriverPhotoKb();
        $maxBytes = $maxKb * 1024;
        foreach (['driver_photo' => 'Foto Driver', 'stnk_photo' => 'Foto STNK', 'sim_photo' => 'Foto SIM', 'ktp_photo' => 'Foto KTP'] as $field => $label) {
            $val = (string) $request->input($field, '');
            if ($val !== '') {
                $rawB64 = str_contains($val, ',') ? explode(',', $val, 2)[1] : $val;
                $byteSize = (int) (strlen($rawB64) * 3 / 4);
                if ($byteSize > $maxBytes) {
                    return response()->json(['message' => "{$label} melebihi batas maksimal {$maxKb} KB."], 422);
                }
            }
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $email,
            'phone' => $phone,
            'nik' => $request->input('nik'),
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'wallet_balance' => 0,
            'points' => 0,
            'biometric_enabled' => (bool) $request->input('biometric_enabled', true),
            'pickup_barcode_enabled' => false,
            'is_active' => false,
            'api_token' => null,
            'driver_session_expires_at' => null,
            'vehicle_type' => $request->input('vehicle_type', $request->role === 'driver' ? 'Ojek Motor & Paket' : null),
            'vehicle_name' => $request->input('vehicle_name'),
            'plate_number' => $request->plate_number ? strtoupper($request->plate_number) : null,
            'driver_status' => 'pending',
            'is_online' => false,
            'bank_name' => $request->role === 'driver' ? 'BCA' : null,
            'bank_account_holder' => $request->role === 'driver' ? $request->name : null,
            'documents_summary' => $request->role === 'driver' ? 'Foto Driver • KTP • SIM • STNK' : 'Akun Penumpang Baru',
            'driver_photo' => MediaStorageService::storeImage($request->input('driver_photo'), 'drivers/profile'),
            'stnk_photo' => MediaStorageService::storeImage($request->input('stnk_photo'), 'drivers/stnk'),
            'sim_photo' => MediaStorageService::storeImage($request->input('sim_photo'), 'drivers/sim'),
            'ktp_photo' => MediaStorageService::storeImage($request->input('ktp_photo'), 'drivers/ktp'),
        ]);

        return response()->json([
            'pending_approval' => true,
            'message' => 'Pendaftaran berhasil! Akun Anda menunggu persetujuan (ACC) dari Admin sebelum bisa login.',
            'user' => $user,
        ], 201);
    }

    public function logout(Request $request)
    {
        if ($user = $this->resolveUser($request)) {
            $user->api_token = null;
            if ($user->role === 'driver') {
                $user->is_online = false;
                $user->driver_session_expires_at = null;
            }
            $user->save();
        }
        return response()->json(['message' => 'Berhasil keluar.']);
    }

    public function me(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        if ($expired = $this->checkDriverSession($user)) {
            return $expired;
        }
        return response()->json([
            'user' => $user,
            'session_expires_at' => $user->driver_session_expires_at?->toIso8601String(),
        ]);
    }

    public function changePassword(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $request->validate([
            'old_password' => 'required|string',
            'new_password' => 'required|string|min:6',
        ]);
        if (! Hash::check($request->old_password, $user->password)) {
            return response()->json(['message' => 'Password lama tidak sesuai.'], 422);
        }
        $user->password = Hash::make($request->new_password);
        $user->save();

        return response()->json(['message' => 'Password berhasil diubah.']);
    }

    public function toggleBiometric(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $user->biometric_enabled = (bool) $request->input('enabled', ! $user->biometric_enabled);
        $user->save();

        return response()->json(['biometric_enabled' => $user->biometric_enabled, 'user' => $user]);
    }

    public function togglePickupBarcode(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $user->pickup_barcode_enabled = (bool) $request->input('enabled', ! $user->pickup_barcode_enabled);
        $user->save();

        return response()->json(['pickup_barcode_enabled' => $user->pickup_barcode_enabled, 'user' => $user]);
    }

    private function getAppFeeConfig(): array
    {
        $enabled = AppSetting::getValue('app_fee_enabled', '0') === '1';
        $amount = max(0, (int) AppSetting::getValue('app_fee_amount', '2000'));
        return [
            'enabled' => $enabled,
            'amount' => $amount,
            'effective_fee' => $enabled ? $amount : 0,
        ];
    }

    public function tariffs()
    {
        $fee = $this->getAppFeeConfig();
        return response()->json([
            'services' => ServiceSetting::all(),
            'promos' => Promo::where('is_active', true)->latest()->get(),
            'order_offer_timeout_minutes' => $this->getOrderOfferTimeoutMinutes(),
            'driver_no_chat_cancel_minutes' => $this->getDriverNoChatCancelMinutes(),
            'max_driver_photo_kb' => $this->getMaxDriverPhotoKb(),
            'app_fee_enabled' => $fee['enabled'],
            'app_fee_amount' => $fee['amount'],
        ]);
    }

    public function activePromos()
    {
        return response()->json([
            'promos' => Promo::where('is_active', true)->latest()->get(),
        ]);
    }

    public function topUpWallet(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $amount = (int) $request->input('amount', 50000);
        $user->wallet_balance += max(1000, $amount);
        $user->save();

        return response()->json(['wallet_balance' => $user->wallet_balance, 'user' => $user]);
    }

    public function listOrders(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $this->rotateExpiredOffers();
        $this->checkNoChatAutoCancel();

        $query = Order::latest();
        if ($user->role === 'customer') {
            $query->where('customer_id', $user->id);
        } elseif ($user->role === 'driver') {
            $query->where('driver_id', $user->id);
        }

        $orders = $query->limit(30)->get();
        $orderIds = $orders->pluck('id')->all();
        $ticketsByOrder = SupportTicket::whereIn('order_id', $orderIds)->latest()->get()->keyBy('order_id');

        $enriched = $orders->map(function ($o) use ($ticketsByOrder) {
            $arr = $o->toArray();
            $arr['ticket'] = $ticketsByOrder->get($o->id);
            return $arr;
        });

        return response()->json(['orders' => $enriched]);
    }

    public function showOrder(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $this->rotateExpiredOffers();
        $this->checkNoChatAutoCancel();
        $order = Order::findOrFail($id);
        $driver = $order->driver_id ? User::find($order->driver_id) : null;

        return response()->json([
            'order' => $order,
            'driver' => $driver ? [
                'id' => $driver->id,
                'name' => $driver->name,
                'phone' => $driver->phone,
                'rating' => $driver->rating,
                'vehicle_type' => $driver->vehicle_type,
                'vehicle_name' => $driver->vehicle_name,
                'plate_number' => $driver->plate_number,
                'current_lat' => $driver->current_lat,
                'current_lng' => $driver->current_lng,
            ] : null,
        ]);
    }

    public function createOrder(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $request->validate([
            'service_type' => 'required|in:motor,mobil,paket_makanan',
            'pickup_address' => 'required|string',
            'dropoff_address' => 'required|string',
            'pickup_lat' => 'required|numeric',
            'pickup_lng' => 'required|numeric',
            'dropoff_lat' => 'required|numeric',
            'dropoff_lng' => 'required|numeric',
            'distance_km' => 'required|numeric|min:0.1',
        ]);

        $setting = ServiceSetting::where('service_key', $request->service_type)->first();
        $rate = $setting?->rate_per_km ?? ($request->service_type === 'mobil' ? 5000 : ($request->service_type === 'paket_makanan' ? 3000 : 2500));
        $minFare = $setting?->min_fare ?? ($request->service_type === 'mobil' ? 20000 : ($request->service_type === 'paket_makanan' ? 12000 : 10000));
        $rawFare = max($minFare, (int) (round(($request->distance_km * $rate) / 500) * 500));

        $discount = 0;
        $appliedCode = null;
        if ($request->filled('promo_code')) {
            $promo = Promo::where('code', strtoupper(trim($request->promo_code)))
                ->where('is_active', true)
                ->first();
            if ($promo) {
                $discount = min($promo->max_discount, (int) round($rawFare * ($promo->discount_percent / 100)));
                $appliedCode = $promo->code;
            }
        }
        $feeCfg = $this->getAppFeeConfig();
        $appFee = $feeCfg['effective_fee'];
        $finalFare = max(5000, $rawFare - $discount) + $appFee;
        $paymentMethod = $request->input('payment_method', 'QuickPay');

        if ($paymentMethod === 'QuickPay' && $user->wallet_balance < $finalFare) {
            return response()->json(['message' => 'Saldo QuickPay tidak mencukupi. Silakan Top Up terlebih dahulu.'], 422);
        }

        $barcodeRequired = (bool) $request->input('pickup_barcode_required', false);
        $barcodeValue = $barcodeRequired ? 'QJK-' . random_int(100000, 999999) : null;

        $order = Order::create([
            'order_code' => 'ORD-' . strtoupper(Str::random(6)),
            'service_type' => $request->service_type,
            'sub_type' => $request->sub_type,
            'customer_id' => $user->id,
            'customer_name' => $user->name,
            'driver_id' => null,
            'driver_name' => null,
            'pickup_address' => $request->pickup_address,
            'dropoff_address' => $request->dropoff_address,
            'pickup_lat' => $request->pickup_lat,
            'pickup_lng' => $request->pickup_lng,
            'dropoff_lat' => $request->dropoff_lat,
            'dropoff_lng' => $request->dropoff_lng,
            'distance_km' => $request->distance_km,
            'fare' => $finalFare,
            'app_fee' => $appFee,
            'payment_method' => $paymentMethod,
            'promo_code' => $appliedCode,
            'discount_amount' => $discount,
            'item_note' => $request->item_note,
            'location_note' => $request->location_note,
            'status' => 'searching',
            'pickup_barcode_required' => $barcodeRequired,
            'pickup_barcode' => $barcodeValue,
            'pickup_barcode_verified' => false,
            'rejected_driver_ids' => [],
        ]);

        if ($paymentMethod === 'QuickPay') {
            $user->wallet_balance -= $finalFare;
            $user->points += 25;
            $user->save();
            WalletTransaction::record($user, 'debit', $finalFare, "Pembayaran Order #{$order->order_code}", $order->id);
        }

        // Dispatch sequentially to nearest online driver with 5-minute window
        $this->assignNextDriver($order);

        return response()->json([
            'order' => $order->fresh(),
            'wallet_balance' => $user->wallet_balance,
        ], 201);
    }

    public function verifyPickupBarcode(Request $request, int $id)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $order = Order::findOrFail($id);
        $code = strtoupper(trim((string) $request->input('barcode', '')));

        if (! $order->pickup_barcode_required) {
            return response()->json(['verified' => true, 'order' => $order]);
        }

        if ($code !== strtoupper((string) $order->pickup_barcode)) {
            return response()->json(['message' => 'Kode barcode penjemputan tidak cocok!'], 422);
        }

        $order->pickup_barcode_verified = true;
        $order->status = 'in_progress';
        $order->save();

        return response()->json(['verified' => true, 'order' => $order]);
    }

    public function updateOrderStatus(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $order = Order::findOrFail($id);
        $status = $request->input('status', 'completed');

        if ($status === 'in_progress' && $order->pickup_barcode_required && ! $order->pickup_barcode_verified) {
            return response()->json([
                'message' => 'Penumpang mengaktifkan keamanan Barcode. Scan atau masukkan kode barcode penumpang terlebih dahulu!',
                'barcode_required' => true,
            ], 422);
        }

        $order->status = $status;
        if ($status === 'completed') {
            $order->completed_at = now();
        }
        $order->save();

        $mustLogout = false;
        $commissionDeducted = 0;
        if ($status === 'completed' && $order->driver_id) {
            $driver = User::find($order->driver_id);
            if ($driver) {
                $commission = $this->calculateOrderCommission($order);
                $netIncome = max(0, $order->fare - $commission);
                $isCash = strcasecmp((string) $order->payment_method, 'Tunai') === 0;

                if ($isCash) {
                    $driver->wallet_balance -= $commission;
                    $driver->today_income += $netIncome;
                    $commissionDeducted = $commission;
                } else {
                    $driver->wallet_balance += $netIncome;
                    $driver->today_income += $netIncome;
                    $commissionDeducted = $commission;
                }
                $driver->today_trips += 1;

                if ($driver->driver_session_expires_at && now()->greaterThanOrEqualTo($driver->driver_session_expires_at)) {
                    $driver->api_token = null;
                    $driver->is_online = false;
                    $mustLogout = true;
                }
                $driver->save();

                if ($isCash && $commission > 0) {
                    WalletTransaction::record($driver, 'debit', $commission, "Potongan Komisi Cash Order #{$order->order_code}", $order->id);
                } elseif (! $isCash && $netIncome > 0) {
                    WalletTransaction::record($driver, 'credit', $netIncome, "Pendapatan Order QuickPay #{$order->order_code}", $order->id);
                }
            }
        }

        return response()->json([
            'order' => $order,
            'must_logout' => $mustLogout,
            'commission_deducted' => $commissionDeducted,
            'driver_wallet_balance' => isset($driver) && $driver ? $driver->wallet_balance : null,
            'driver_today_income' => isset($driver) && $driver ? $driver->today_income : null,
        ]);
    }

    public function cancelOrder(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $order = Order::findOrFail($id);

        // Passenger can cancel anytime ONLY before driver accepts (status === 'searching')
        if ($order->status !== 'searching') {
            return response()->json([
                'message' => 'Pesanan tidak dapat dibatalkan karena sudah diterima oleh driver.',
            ], 422);
        }

        $order->status = 'cancelled';
        $order->offered_driver_id = null;
        $order->offer_expires_at = null;
        $order->save();

        if ($order->payment_method === 'QuickPay' && $order->customer_id) {
            $cust = User::find($order->customer_id);
            if ($cust) {
                $cust->wallet_balance += $order->fare;
                $cust->save();
                WalletTransaction::record($cust, 'credit', $order->fare, "Refund Batal Order #{$order->order_code}", $order->id);
            }
        }

        return response()->json([
            'order' => $order,
            'wallet_balance' => $user->fresh()->wallet_balance,
        ]);
    }

    public function driverUpdateLocation(Request $request)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        if ($expired = $this->checkDriverSession($driver)) {
            return $expired;
        }
        $request->validate([
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);
        $driver->current_lat = $request->lat;
        $driver->current_lng = $request->lng;
        $driver->save();

        return response()->json(['ok' => true]);
    }

    public function driverIncomingOrders(Request $request)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        if ($expired = $this->checkDriverSession($driver)) {
            return $expired;
        }

        $this->rotateExpiredOffers();
        $this->checkNoChatAutoCancel();

        // Active trip first
        $activeOrder = Order::where('driver_id', $driver->id)
            ->whereIn('status', ['accepted', 'arrived_pickup', 'in_progress'])
            ->latest()
            ->first();

        // Sequential offer assigned to THIS driver
        $offeredOrder = null;
        if (! $activeOrder && $driver->is_online && $driver->driver_status === 'approved') {
            $offeredOrder = Order::where('status', 'searching')
                ->where('offered_driver_id', $driver->id)
                ->latest()
                ->first();
        }

        $attachCustomer = function (?Order $ord) {
            if (! $ord) return null;
            $arr = $ord->toArray();
            $cust = $ord->customer_id ? User::find($ord->customer_id) : null;
            $arr['customer_profile'] = [
                'id' => $cust?->id,
                'name' => $cust?->name ?? $ord->customer_name,
                'phone' => $cust?->phone ?? '-',
                'rating' => $cust?->rating ?? 5.0,
            ];
            return $arr;
        };

        return response()->json([
            'active_order' => $attachCustomer($activeOrder),
            'offered_order' => $attachCustomer($offeredOrder),
            'driver_wallet_balance' => $driver->wallet_balance,
            'driver_today_income' => $driver->today_income,
            'session_expires_at' => $driver->driver_session_expires_at?->toIso8601String(),
        ]);
    }

    public function driverToggleOnline(Request $request)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        if ($expired = $this->checkDriverSession($driver)) {
            return $expired;
        }
        if ($driver->driver_status !== 'approved') {
            return response()->json(['message' => 'Akun mitra Anda masih menunggu verifikasi Admin.'], 403);
        }

        $driver->is_online = (bool) $request->input('is_online', ! $driver->is_online);
        $driver->save();

        if ($driver->is_online) {
            $this->rotateExpiredOffers();
        }

        return response()->json(['is_online' => $driver->is_online, 'user' => $driver]);
    }

    public function driverAcceptOrder(Request $request, int $id)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        if ($expired = $this->checkDriverSession($driver)) {
            return $expired;
        }

        $order = Order::findOrFail($id);
        if ($order->status !== 'searching') {
            return response()->json(['message' => 'Pesanan sudah tidak tersedia atau dibatalkan penumpang.'], 422);
        }

        if (strcasecmp((string) $order->payment_method, 'Tunai') === 0) {
            $reqCommission = $this->calculateOrderCommission($order);
            if ($driver->wallet_balance < $reqCommission) {
                return response()->json([
                    'message' => 'Saldo dompet Anda tidak mencukupi untuk komisi pesanan Tunai ini (butuh minimal Rp ' . number_format($reqCommission, 0, ',', '.') . ').',
                ], 422);
            }
        }

        $order->driver_id = $driver->id;
        $order->driver_name = $driver->name;
        $order->offered_driver_id = null;
        $order->offer_expires_at = null;
        $order->status = 'accepted';
        $order->accepted_at = now();
        $order->save();

        return response()->json(['order' => $order]);
    }

    public function driverRejectOrder(Request $request, int $id)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $order = Order::findOrFail($id);
        if ($order->status === 'searching') {
            $rejected = is_array($order->rejected_driver_ids) ? $order->rejected_driver_ids : [];
            if (! in_array($driver->id, $rejected)) {
                $rejected[] = $driver->id;
            }
            $order->rejected_driver_ids = $rejected;
            $order->offered_driver_id = null;
            $order->offer_expires_at = null;
            $order->save();

            // Immediately rotate to next nearest online driver
            $this->assignNextDriver($order);
        }

        return response()->json(['ok' => true]);
    }

    public function driverPayout(Request $request)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $bankNum = trim((string) $driver->bank_account_number);
        if ($bankNum === '' || $bankNum === '-' || strlen($bankNum) < 6) {
            return response()->json([
                'message' => 'Nomor rekening belum diisi! Lengkapi nomor rekening Anda di menu Akun sebelum menarik saldo.',
            ], 422);
        }
        $amount = $driver->wallet_balance;
        $driver->wallet_balance = 0;
        $driver->save();
        if ($amount > 0) {
            WalletTransaction::record($driver, 'debit', $amount, "Penarikan Dana ke {$driver->bank_name} ({$driver->bank_account_number})");
        }

        return response()->json([
            'withdrawn_amount' => $amount,
            'wallet_balance' => 0,
            'bank_name' => $driver->bank_name,
            'bank_account_number' => $driver->bank_account_number,
        ]);
    }

    public function driverUpdateBank(Request $request)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $request->validate([
            'bank_name' => 'required|string',
            'bank_account_number' => 'required|string|min:6|max:20',
            'bank_account_holder' => 'required|string|max:120',
        ]);
        $driver->update($request->only(['bank_name', 'bank_account_number', 'bank_account_holder']));

        return response()->json(['user' => $driver]);
    }

    public function driverCloseAccount(Request $request)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $driver->driver_status = 'closed';
        $driver->is_online = false;
        $driver->is_active = false;
        $driver->api_token = null;
        $driver->save();

        return response()->json(['message' => 'Akun mitra telah ditutup permanen.']);
    }

    public function mapPoints()
    {
        return response()->json([
            'points' => MapPoint::latest()->get(),
        ]);
    }

    public function getTopupQr()
    {
        return response()->json([
            'qr_image' => AppSetting::getValue('topup_qris_image'),
            'qr_label' => AppSetting::getValue('topup_qris_label', 'QRIS Resmi Quick Jek'),
        ]);
    }

    public function listTopupRequests(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        return response()->json([
            'wallet_balance' => $user->wallet_balance,
            'qr_image' => AppSetting::getValue('topup_qris_image'),
            'qr_label' => AppSetting::getValue('topup_qris_label', 'QRIS Resmi Quick Jek'),
            'requests' => TopupRequest::where('user_id', $user->id)
                ->latest()
                ->limit(20)
                ->get(['id', 'amount', 'note', 'status', 'admin_note', 'created_at', 'processed_at']),
        ]);
    }

    public function createTopupRequest(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $request->validate([
            'amount' => 'required|integer|min:5000',
            'proof_image' => 'required|string',
            'note' => 'nullable|string|max:255',
        ]);

        $proofUrl = MediaStorageService::storeImage($request->proof_image, 'topups');

        $topup = TopupRequest::create([
            'user_id' => $user->id,
            'user_name' => $user->name,
            'amount' => (int) $request->amount,
            'proof_image' => $proofUrl,
            'note' => $request->note,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Permintaan Top Up berhasil dikirim! Menunggu konfirmasi dari Admin.',
            'request' => $topup->only(['id', 'amount', 'note', 'status', 'created_at']),
        ], 201);
    }

    public function getOrderChat(Request $request, int $orderId)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $order = Order::findOrFail($orderId);
        if ($user->id !== $order->customer_id && $user->id !== $order->driver_id) {
            return response()->json(['message' => 'Akses chat ditolak.'], 403);
        }

        // Auto-expire order chat 24 hours after completion
        if ($order->status === 'completed') {
            $doneAt = $order->completed_at ?? $order->updated_at;
            if ($doneAt && now()->diffInHours($doneAt) >= 24) {
                ChatMessage::where('room_type', 'order')->where('order_id', $order->id)->delete();
                return response()->json([
                    'order' => $order->only(['id', 'order_code', 'customer_name', 'driver_name', 'status']),
                    'messages' => [],
                    'expired' => true,
                ]);
            }
        }

        $messages = ChatMessage::where('room_type', 'order')
            ->where('order_id', $order->id)
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'order' => $order->only(['id', 'order_code', 'customer_name', 'driver_name', 'status', 'chat_closed_by_customer']),
            'messages' => $messages,
            'expired' => false,
            'closed' => (bool) $order->chat_closed_by_customer,
        ]);
    }

    public function sendOrderChat(Request $request, int $orderId)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $order = Order::findOrFail($orderId);
        if ($user->id !== $order->customer_id && $user->id !== $order->driver_id) {
            return response()->json(['message' => 'Akses chat ditolak.'], 403);
        }

        if ($order->chat_closed_by_customer) {
            return response()->json(['message' => 'Sesi chat ini telah diakhiri oleh penumpang.'], 422);
        }

        $request->validate([
            'message' => 'required|string|max:1000',
        ]);

        // #3: Record driver's first chat timestamp so auto-cancel won't trigger
        if ($user->id === $order->driver_id && ! $order->driver_first_chat_at) {
            $order->driver_first_chat_at = now();
            $order->save();
        }

        $msg = ChatMessage::create([
            'room_type' => 'order',
            'order_id' => $order->id,
            'user_id' => $order->customer_id,
            'sender_id' => $user->id,
            'sender_name' => $user->name,
            'sender_role' => $user->role,
            'message' => trim($request->message),
        ]);

        return response()->json(['message' => $msg], 201);
    }

    public function getSupportChat(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $messages = ChatMessage::where('room_type', 'support')
            ->where('user_id', $user->id)
            ->orderBy('id', 'asc')
            ->get();

        return response()->json(['messages' => $messages]);
    }

    public function sendSupportChat(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $request->validate([
            'message' => 'required|string|max:1000',
        ]);

        $msg = ChatMessage::create([
            'room_type' => 'support',
            'order_id' => null,
            'user_id' => $user->id,
            'sender_id' => $user->id,
            'sender_name' => $user->name,
            'sender_role' => $user->role,
            'message' => trim($request->message),
        ]);

        return response()->json(['message' => $msg], 201);
    }

    private function resolveAdmin(Request $request): ?User
    {
        $user = $this->resolveUser($request);
        if ($user && in_array($user->role, ['admin', 'superadmin'])) {
            return $user;
        }
        return null;
    }

    public function adminPoll(Request $request)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }

        return response()->json([
            'counters' => [
                'pending_users_count' => User::whereIn('role', ['customer', 'driver'])->where('driver_status', 'pending')->count(),
                'latest_pending_user_id' => (int) (User::whereIn('role', ['customer', 'driver'])->where('driver_status', 'pending')->max('id') ?? 0),
                'pending_topups_count' => TopupRequest::where('status', 'pending')->count(),
                'latest_topup_id' => (int) (TopupRequest::max('id') ?? 0),
                'latest_support_msg_id' => (int) (ChatMessage::where('room_type', 'support')->max('id') ?? 0),
                'latest_order_id' => (int) (Order::max('id') ?? 0),
            ],
        ]);
    }

    public function adminOverview(Request $request)
    {
        $admin = $this->resolveAdmin($request);
        if (! $admin) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }

        $pendingUsers = User::whereIn('role', ['customer', 'driver'])
            ->where('driver_status', 'pending')
            ->latest()
            ->get(['id', 'name', 'email', 'phone', 'role', 'vehicle_type', 'plate_number', 'driver_photo', 'stnk_photo', 'sim_photo', 'ktp_photo', 'created_at']);

        $topups = TopupRequest::latest()->limit(30)->get();
        $mapPoints = MapPoint::latest()->get();
        $orders = Order::latest()->limit(20)->get();

        $supportMessages = ChatMessage::where('room_type', 'support')
            ->orderBy('id', 'asc')
            ->get()
            ->groupBy('user_id');

        $supportThreads = [];
        $latestSupportMessageId = 0;
        foreach ($supportMessages as $uid => $msgs) {
            $u = User::find($uid);
            $last = $msgs->last();
            if ($last && $last->id > $latestSupportMessageId) {
                $latestSupportMessageId = $last->id;
            }
            $supportThreads[] = [
                'user_id' => (int) $uid,
                'user_name' => $u?->name ?? ($msgs->first()?->sender_name ?? 'Pengguna #' . $uid),
                'user_role' => $u?->role ?? 'customer',
                'user_phone' => $u?->phone ?? '-',
                'last_message' => $last?->message ?? '',
                'last_sender_role' => $last?->sender_role ?? '',
                'last_id' => $last?->id ?? 0,
                'messages' => $msgs->values(),
            ];
        }
        usort($supportThreads, fn ($a, $b) => $b['last_id'] <=> $a['last_id']);

        $allUsers = User::whereIn('role', ['customer', 'driver'])
            ->latest()
            ->limit(100)
            ->get(['id', 'name', 'email', 'phone', 'nik', 'role', 'is_active', 'driver_status', 'rating', 'wallet_balance', 'vehicle_type', 'plate_number', 'driver_photo', 'stnk_photo', 'sim_photo', 'ktp_photo', 'password_reset_requested', 'password_reset_requested_at', 'created_at']);

        $walletTransactions = WalletTransaction::latest()->limit(80)->get();
        $tickets = SupportTicket::latest()->limit(40)->get();
        $feeCfg = $this->getAppFeeConfig();

        return response()->json([
            'pending_users' => $pendingUsers,
            'all_users' => $allUsers,
            'topups' => $topups,
            'tickets' => $tickets,
            'wallet_transactions' => $walletTransactions,
            'map_points' => $mapPoints,
            'orders' => $orders,
            'support_threads' => $supportThreads,
            'qr_image' => AppSetting::getValue('topup_qris_image'),
            'qr_label' => AppSetting::getValue('topup_qris_label', 'QRIS Resmi Quick Jek'),
            'order_offer_timeout_minutes' => $this->getOrderOfferTimeoutMinutes(),
            'driver_no_chat_cancel_minutes' => $this->getDriverNoChatCancelMinutes(),
            'max_driver_photo_kb' => $this->getMaxDriverPhotoKb(),
            'app_fee_enabled' => $feeCfg['enabled'],
            'app_fee_amount' => $feeCfg['amount'],
            'counters' => [
                'pending_users_count' => $pendingUsers->count(),
                'latest_pending_user_id' => $pendingUsers->max('id') ?? 0,
                'pending_topups_count' => $topups->where('status', 'pending')->count(),
                'latest_topup_id' => $topups->max('id') ?? 0,
                'latest_support_msg_id' => $latestSupportMessageId,
                'latest_order_id' => $orders->max('id') ?? 0,
            ],
        ]);
    }

    public function adminVerifyUser(Request $request, int $id)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $user = User::whereIn('role', ['customer', 'driver'])->findOrFail($id);
        $action = $request->input('action', 'approve');
        if ($action === 'approve') {
            $user->driver_status = 'approved';
            $user->is_active = true;
            $user->save();
            return response()->json(['message' => "{$user->name} telah disetujui (ACC)!", 'user' => $user]);
        }
        $user->driver_status = 'rejected';
        $user->is_active = false;
        $user->save();
        return response()->json(['message' => "Pendaftaran {$user->name} ditolak.", 'user' => $user]);
    }

    public function adminApproveTopup(Request $request, int $id)
    {
        $admin = $this->resolveAdmin($request);
        if (! $admin) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $topup = TopupRequest::findOrFail($id);
        if ($topup->status !== 'pending') {
            return response()->json(['message' => 'Top Up sudah diproses sebelumnya.'], 422);
        }
        $user = User::find($topup->user_id);
        if ($user) {
            $user->wallet_balance += $topup->amount;
            $user->save();
            WalletTransaction::record($user, 'credit', $topup->amount, 'Top Up QuickPay Disetujui Admin');
        }
        $topup->status = 'approved';
        $topup->admin_note = 'Dikonfirmasi oleh ' . $admin->name;
        $topup->processed_at = now();
        $topup->save();

        return response()->json(['message' => 'Top Up berhasil dikonfirmasi & saldo ditambahkan!', 'topup' => $topup]);
    }

    public function adminRejectTopup(Request $request, int $id)
    {
        $admin = $this->resolveAdmin($request);
        if (! $admin) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $topup = TopupRequest::findOrFail($id);
        if ($topup->status !== 'pending') {
            return response()->json(['message' => 'Top Up sudah diproses sebelumnya.'], 422);
        }
        $topup->status = 'rejected';
        $topup->admin_note = 'Ditolak oleh ' . $admin->name;
        $topup->processed_at = now();
        $topup->save();

        return response()->json(['message' => 'Permintaan Top Up ditolak.', 'topup' => $topup]);
    }

    public function adminUpdateTopupQr(Request $request)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $request->validate([
            'qr_image' => 'nullable|string',
            'qr_label' => 'nullable|string|max:150',
        ]);
        if ($request->filled('qr_label')) {
            AppSetting::setValue('topup_qris_label', trim($request->qr_label));
        }
        if ($request->filled('qr_image')) {
            $qrUrl = MediaStorageService::storeImage($request->qr_image, 'qris');
            AppSetting::setValue('topup_qris_image', $qrUrl);
        }
        return response()->json([
            'message' => 'QR Code pembayaran statis berhasil diperbarui!',
            'qr_image' => AppSetting::getValue('topup_qris_image'),
            'qr_label' => AppSetting::getValue('topup_qris_label', 'QRIS Resmi Quick Jek'),
        ]);
    }

    public function adminReplySupportChat(Request $request, int $userId)
    {
        $admin = $this->resolveAdmin($request);
        if (! $admin) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $request->validate(['message' => 'required|string|max:1000']);

        $msg = ChatMessage::create([
            'room_type' => 'support',
            'order_id' => null,
            'user_id' => $userId,
            'sender_id' => $admin->id,
            'sender_name' => $admin->name . ' (Admin)',
            'sender_role' => 'admin',
            'message' => trim($request->message),
        ]);

        return response()->json(['message' => $msg], 201);
    }

    public function adminStoreMapPoint(Request $request)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $request->validate([
            'name' => 'required|string|max:120',
            'category' => 'nullable|string|max:60',
            'coordinates' => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
        ]);

        $clean = trim(str_replace(['(', ')'], '', $request->coordinates));
        $parts = array_map('trim', explode(',', $clean));
        if (count($parts) !== 2 || ! is_numeric($parts[0]) || ! is_numeric($parts[1])) {
            return response()->json(['message' => 'Format koordinat tidak valid. Contoh: -6.982413810214561, 112.52537536282325'], 422);
        }

        $point = MapPoint::create([
            'name' => trim($request->name),
            'category' => $request->input('category', 'Umum'),
            'latitude' => (float) $parts[0],
            'longitude' => (float) $parts[1],
            'description' => $request->description,
        ]);

        return response()->json(['message' => 'Titik poin berhasil ditambahkan!', 'point' => $point], 201);
    }

    public function adminDeleteMapPoint(Request $request, int $id)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $point = MapPoint::findOrFail($id);
        $point->delete();
        return response()->json(['message' => 'Titik poin berhasil dihapus.']);
    }

    public function adminUpdateOrderTimeout(Request $request)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $request->validate([
            'minutes' => 'required|integer|min:1|max:60',
        ]);
        AppSetting::setValue('order_offer_timeout_minutes', (string) (int) $request->minutes);
        return response()->json([
            'message' => "Waktu batas terima orderan driver diubah menjadi {$request->minutes} menit.",
            'order_offer_timeout_minutes' => (int) $request->minutes,
        ]);
    }

    public function forgotPassword(Request $request)
    {
        $request->validate(['identifier' => 'required|string']);
        $id = trim($request->identifier);
        $user = User::where(function ($q) use ($id) {
            $q->where('email', $id)->orWhere('phone', $id);
        })->whereIn('role', ['customer', 'driver'])->first();

        if (! $user) {
            return response()->json(['message' => 'Akun dengan email/HP tersebut tidak ditemukan.'], 404);
        }

        $user->password_reset_requested = true;
        $user->password_reset_requested_at = now();
        $user->save();

        return response()->json([
            'message' => 'Permintaan lupa password dikirim ke Admin! Silakan hubungi Admin untuk mendapatkan password baru Anda.',
        ]);
    }

    public function walletTransactions(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $q = WalletTransaction::where('user_id', $user->id)->latest();
        if (in_array($request->query('type'), ['credit', 'debit'])) {
            $q->where('type', $request->query('type'));
        }
        if ($request->filled('start_date')) {
            $q->whereDate('created_at', '>=', $request->query('start_date'));
        }
        if ($request->filled('end_date')) {
            $q->whereDate('created_at', '<=', $request->query('end_date'));
        }

        return response()->json([
            'wallet_balance' => $user->wallet_balance,
            'transactions' => $q->limit(100)->get(),
        ]);
    }

    public function rateOrder(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'review' => 'nullable|string|max:255',
        ]);

        $order = Order::findOrFail($id);
        if ($order->status !== 'completed') {
            return response()->json(['message' => 'Penilaian hanya bisa diberikan setelah pesanan selesai.'], 422);
        }

        if ($user->id === $order->customer_id) {
            $order->driver_rating = (int) $request->rating;
            $order->driver_review = $request->review;
            $order->save();

            if ($order->driver_id) {
                $avg = Order::where('driver_id', $order->driver_id)->whereNotNull('driver_rating')->avg('driver_rating');
                if ($avg) {
                    User::where('id', $order->driver_id)->update(['rating' => round($avg, 2)]);
                }
            }
            return response()->json(['message' => 'Terima kasih atas penilaian Anda untuk Driver!', 'order' => $order]);
        }

        if ($user->id === $order->driver_id) {
            $order->customer_rating = (int) $request->rating;
            $order->customer_review = $request->review;
            $order->save();

            if ($order->customer_id) {
                $avg = Order::where('customer_id', $order->customer_id)->whereNotNull('customer_rating')->avg('customer_rating');
                if ($avg) {
                    User::where('id', $order->customer_id)->update(['rating' => round($avg, 2)]);
                }
            }
            return response()->json(['message' => 'Terima kasih atas penilaian Anda untuk Penumpang!', 'order' => $order]);
        }

        return response()->json(['message' => 'Akses ditolak.'], 403);
    }

    public function complainOrder(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $request->validate(['subject' => 'required|string|max:255']);
        $order = Order::findOrFail($id);

        $ticket = SupportTicket::create([
            'ticket_code' => 'TKT-' . strtoupper(Str::random(5)),
            'order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'driver_id' => $order->driver_id,
            'service_label' => $order->service_label . " (#{$order->order_code})",
            'subject' => trim($request->subject),
            'reporter_name' => $user->name,
            'status' => 'open',
            'customer_confirmed_resolved' => false,
        ]);

        return response()->json([
            'message' => "Komplain #{$ticket->ticket_code} berhasil dikirim ke Admin!",
            'ticket' => $ticket,
        ], 201);
    }

    public function tipOrder(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (! $user || $user->role !== 'customer') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $request->validate(['amount' => 'required|integer|min:1000|max:1000000']);
        $order = Order::findOrFail($id);
        if ($order->customer_id !== $user->id || ! $order->driver_id) {
            return response()->json(['message' => 'Pesanan tidak valid untuk tips.'], 422);
        }
        $amt = (int) $request->amount;
        if ($user->wallet_balance < $amt) {
            return response()->json(['message' => 'Saldo QuickPay Anda tidak mencukupi untuk memberikan tips ini.'], 422);
        }

        $user->wallet_balance -= $amt;
        $user->save();
        WalletTransaction::record($user, 'debit', $amt, "Tips untuk Driver Order #{$order->order_code}", $order->id);

        $driver = User::find($order->driver_id);
        if ($driver) {
            $driver->wallet_balance += $amt;
            $driver->today_income += $amt;
            $driver->save();
            WalletTransaction::record($driver, 'credit', $amt, "Tips dari Penumpang Order #{$order->order_code}", $order->id);
        }

        $order->tip_amount = ($order->tip_amount ?? 0) + $amt;
        $order->save();

        return response()->json([
            'message' => 'Tips Rp ' . number_format($amt, 0, ',', '.') . ' berhasil dikirim ke Driver!',
            'wallet_balance' => $user->wallet_balance,
            'order' => $order,
        ]);
    }

    public function driverCancelNoShow(Request $request, int $id)
    {
        $driver = $this->resolveUser($request);
        if (! $driver || $driver->role !== 'driver') {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $order = Order::findOrFail($id);
        if ($order->driver_id !== $driver->id || $order->status !== 'arrived_pickup') {
            return response()->json(['message' => 'Pembatalan hanya dapat dilakukan saat Anda sudah tiba di titik penjemputan.'], 422);
        }

        $order->status = 'cancelled';
        $order->cancel_reason = $request->input('reason', 'Customer tidak berada di titik penjemputan.');
        $order->save();

        if ($order->payment_method === 'QuickPay' && $order->customer_id) {
            $cust = User::find($order->customer_id);
            if ($cust) {
                $cust->wallet_balance += $order->fare;
                $cust->save();
                WalletTransaction::record($cust, 'credit', $order->fare, "Refund Batal Jemput #{$order->order_code}", $order->id);
            }
        }

        return response()->json(['message' => 'Pesanan dibatalkan karena customer tidak ada di titik jemput.', 'order' => $order]);
    }

    public function endOrderChat(Request $request, int $orderId)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $order = Order::findOrFail($orderId);
        if ($user->id !== $order->customer_id) {
            return response()->json(['message' => 'Hanya penumpang yang dapat mengakhiri sesi chat.'], 403);
        }
        $order->chat_closed_by_customer = true;
        $order->save();

        return response()->json(['message' => 'Sesi chat telah diakhiri.', 'closed' => true]);
    }

    public function listMyTickets(Request $request)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $q = SupportTicket::latest();
        if ($user->role === 'customer') {
            $q->where('customer_id', $user->id);
        } elseif ($user->role === 'driver') {
            $q->where('driver_id', $user->id);
        }
        return response()->json(['tickets' => $q->limit(30)->get()]);
    }

    public function getTicketChat(Request $request, int $ticketId)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $ticket = SupportTicket::findOrFail($ticketId);
        $isParticipant = in_array($user->role, ['admin', 'superadmin'])
            || $user->id === $ticket->customer_id
            || $user->id === $ticket->driver_id;
        if (! $isParticipant) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $messages = ChatMessage::where('room_type', 'ticket')
            ->where('order_id', $ticket->id)
            ->orderBy('id', 'asc')
            ->get();

        return response()->json(['ticket' => $ticket, 'messages' => $messages]);
    }

    public function sendTicketChat(Request $request, int $ticketId)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $ticket = SupportTicket::findOrFail($ticketId);
        $isParticipant = in_array($user->role, ['admin', 'superadmin'])
            || $user->id === $ticket->customer_id
            || $user->id === $ticket->driver_id;
        if (! $isParticipant) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }
        $request->validate(['message' => 'required|string|max:1000']);

        $roleLabel = in_array($user->role, ['admin', 'superadmin']) ? ' (Admin)' : ($user->role === 'driver' ? ' (Driver)' : ' (Penumpang)');
        $msg = ChatMessage::create([
            'room_type' => 'ticket',
            'order_id' => $ticket->id,
            'user_id' => $ticket->customer_id,
            'sender_id' => $user->id,
            'sender_name' => $user->name . $roleLabel,
            'sender_role' => $user->role,
            'message' => trim($request->message),
        ]);

        return response()->json(['message' => $msg], 201);
    }

    public function confirmTicketResolved(Request $request, int $ticketId)
    {
        $user = $this->resolveUser($request);
        if (! $user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $ticket = SupportTicket::findOrFail($ticketId);
        if ($user->id !== $ticket->customer_id) {
            return response()->json(['message' => 'Hanya penumpang pelapor yang dapat mengonfirmasi penyelesaian keluhan.'], 403);
        }
        $ticket->customer_confirmed_resolved = true;
        $ticket->status = 'resolved';
        $ticket->save();

        return response()->json(['message' => "Keluhan #{$ticket->ticket_code} dikonfirmasi selesai!", 'ticket' => $ticket]);
    }

    public function adminUpdateOperationalRules(Request $request)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        if ($request->has('driver_no_chat_cancel_minutes')) {
            $mins = max(0, min(60, (int) $request->input('driver_no_chat_cancel_minutes')));
            AppSetting::setValue('driver_no_chat_cancel_minutes', (string) $mins);
        }
        if ($request->has('max_driver_photo_kb')) {
            $kb = max(100, min(10240, (int) $request->input('max_driver_photo_kb')));
            AppSetting::setValue('max_driver_photo_kb', (string) $kb);
        }

        return response()->json([
            'message' => 'Aturan operasional global berhasil diperbarui!',
            'driver_no_chat_cancel_minutes' => $this->getDriverNoChatCancelMinutes(),
            'max_driver_photo_kb' => $this->getMaxDriverPhotoKb(),
        ]);
    }

    public function adminToggleUserActive(Request $request, int $id)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $user = User::whereIn('role', ['customer', 'driver'])->findOrFail($id);
        $user->is_active = ! $user->is_active;
        if (! $user->is_active) {
            $user->api_token = null;
            $user->is_online = false;
        }
        $user->save();

        return response()->json([
            'message' => $user->is_active ? "Akun {$user->name} diaktifkan." : "Akun {$user->name} dinonaktifkan.",
            'user' => $user,
        ]);
    }

    public function adminResetUserPassword(Request $request, int $id)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $user = User::whereIn('role', ['customer', 'driver'])->findOrFail($id);
        $newPassword = 'QJ' . random_int(100000, 999999);
        $user->password = Hash::make($newPassword);
        $user->password_reset_requested = false;
        $user->password_reset_requested_at = null;
        $user->save();

        return response()->json([
            'message' => "Password baru untuk {$user->name}: {$newPassword}",
            'new_password' => $newPassword,
        ]);
    }

    public function adminUpdateDriverPhotos(Request $request, int $id)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $user = User::where('role', 'driver')->findOrFail($id);
        foreach (['ktp_photo' => 'drivers/ktp', 'stnk_photo' => 'drivers/stnk', 'sim_photo' => 'drivers/sim', 'driver_photo' => 'drivers/profile'] as $field => $folder) {
            if ($request->filled($field)) {
                $user->$field = MediaStorageService::storeImage($request->input($field), $folder);
            }
        }
        $user->save();

        return response()->json(['message' => "Foto dokumen {$user->name} berhasil diperbarui!", 'user' => $user]);
    }

    public function adminUpdateAppFee(Request $request)
    {
        if (! $this->resolveAdmin($request)) {
            return response()->json(['message' => 'Unauthorized Admin'], 401);
        }
        $request->validate([
            'enabled' => 'required|boolean',
            'amount' => 'required|integer|min:0|max:50000',
        ]);
        AppSetting::setValue('app_fee_enabled', $request->boolean('enabled') ? '1' : '0');
        AppSetting::setValue('app_fee_amount', (string) (int) $request->amount);

        return response()->json([
            'message' => $request->boolean('enabled')
                ? 'Biaya aplikasi diaktifkan: Rp ' . number_format((int) $request->amount, 0, ',', '.')
                : 'Biaya aplikasi dinonaktifkan.',
            'app_fee_enabled' => $request->boolean('enabled'),
            'app_fee_amount' => (int) $request->amount,
        ]);
    }
}
