<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ServiceSetting;
use App\Models\User;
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

    public function login(Request $request)
    {
        $request->validate([
            'identifier' => 'required|string',
            'password' => 'required|string',
            'role' => 'nullable|string',
        ]);

        $identifier = trim($request->identifier);
        $user = User::where('email', $identifier)
            ->orWhere('phone', $identifier)
            ->first();

        if (! $user && $request->role) {
            $user = User::where('role', $request->role)->first();
        }

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Email/HP atau password tidak sesuai.'], 401);
        }

        $user->api_token = Str::random(60);
        $user->save();

        return response()->json([
            'token' => $user->api_token,
            'user' => $user,
            'google_maps_api_key' => env('GOOGLE_MAPS_API_KEY'),
        ]);
    }

    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:30',
            'password' => 'required|string|min:6',
            'role' => 'required|in:customer,driver',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'wallet_balance' => $request->role === 'customer' ? 185000 : 0,
            'points' => $request->role === 'customer' ? 100 : 0,
            'biometric_enabled' => (bool) $request->input('biometric_enabled', true),
            'is_active' => true,
            'api_token' => Str::random(60),
            'vehicle_type' => $request->input('vehicle_type', $request->role === 'driver' ? 'Ojek Motor & Paket' : null),
            'vehicle_name' => $request->input('vehicle_name', $request->role === 'driver' ? 'Honda Vario 160' : null),
            'plate_number' => $request->plate_number ? strtoupper($request->plate_number) : null,
            'driver_status' => $request->role === 'driver' ? 'pending' : 'approved',
            'is_online' => false,
            'bank_name' => $request->role === 'driver' ? 'BCA' : null,
            'bank_account_holder' => $request->role === 'driver' ? $request->name : null,
            'documents_summary' => $request->role === 'driver' ? 'KTP • SIM • STNK' : null,
        ]);

        return response()->json([
            'token' => $user->api_token,
            'user' => $user,
            'google_maps_api_key' => env('GOOGLE_MAPS_API_KEY'),
        ], 201);
    }

    public function logout(Request $request)
    {
        if ($user = $this->resolveUser($request)) {
            $user->api_token = null;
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
        return response()->json([
            'user' => $user,
            'google_maps_api_key' => env('GOOGLE_MAPS_API_KEY'),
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

    public function tariffs()
    {
        return response()->json([
            'services' => ServiceSetting::all(),
            'google_maps_api_key' => env('GOOGLE_MAPS_API_KEY'),
        ]);
    }

    public function topUpWallet(Request $request)
    {
        $user = $this->resolveUser($request) ?? User::where('role', 'customer')->first();
        $amount = (int) $request->input('amount', 50000);
        $user->wallet_balance += max(1000, $amount);
        $user->save();

        return response()->json(['wallet_balance' => $user->wallet_balance, 'user' => $user]);
    }

    public function listOrders(Request $request)
    {
        $user = $this->resolveUser($request);
        $query = Order::latest();
        if ($user) {
            if ($user->role === 'customer') {
                $query->where('customer_id', $user->id);
            } elseif ($user->role === 'driver') {
                $query->where('driver_id', $user->id);
            }
        }
        return response()->json(['orders' => $query->limit(30)->get()]);
    }

    public function createOrder(Request $request)
    {
        $user = $this->resolveUser($request) ?? User::where('role', 'customer')->first();
        $request->validate([
            'service_type' => 'required|in:motor,mobil,paket_makanan',
            'pickup_address' => 'required|string',
            'dropoff_address' => 'required|string',
            'fare' => 'required|integer|min:1000',
        ]);

        if ($user && $user->wallet_balance < $request->fare && $request->input('payment_method', 'QuickPay') === 'QuickPay') {
            return response()->json(['message' => 'Saldo QuickPay tidak mencukupi.'], 422);
        }

        if ($user && $request->input('payment_method', 'QuickPay') === 'QuickPay') {
            $user->wallet_balance -= (int) $request->fare;
            $user->points += 25;
            $user->save();
        }

        $driver = User::where('role', 'driver')->where('driver_status', 'approved')->first();

        $order = Order::create([
            'order_code' => 'ORD-' . rand(920, 9999),
            'service_type' => $request->service_type,
            'sub_type' => $request->sub_type,
            'customer_id' => $user?->id,
            'customer_name' => $user?->name ?? 'Raka Pratama',
            'driver_id' => $driver?->id,
            'driver_name' => $driver?->name ?? 'Budi Santoso',
            'pickup_address' => $request->pickup_address,
            'dropoff_address' => $request->dropoff_address,
            'pickup_lat' => $request->input('pickup_lat', -6.2088),
            'pickup_lng' => $request->input('pickup_lng', 106.8229),
            'dropoff_lat' => $request->input('dropoff_lat', -6.2241),
            'dropoff_lng' => $request->input('dropoff_lng', 106.8358),
            'distance_km' => $request->input('distance_km', 4.2),
            'fare' => (int) $request->fare,
            'payment_method' => $request->input('payment_method', 'QuickPay'),
            'item_note' => $request->item_note,
            'status' => 'searching',
        ]);

        return response()->json([
            'order' => $order,
            'driver' => $driver,
            'wallet_balance' => $user?->wallet_balance,
        ], 201);
    }

    public function updateOrderStatus(Request $request, int $id)
    {
        $order = Order::findOrFail($id);
        $status = $request->input('status', 'completed');
        $order->status = $status;
        $order->save();

        if ($status === 'completed' && $order->driver_id) {
            $driver = User::find($order->driver_id);
            if ($driver) {
                $driver->today_income += $order->fare;
                $driver->wallet_balance += $order->fare;
                $driver->today_trips += 1;
                $driver->save();
            }
        }

        return response()->json(['order' => $order]);
    }

    public function cancelOrder(int $id)
    {
        $order = Order::findOrFail($id);
        $order->status = 'cancelled';
        $order->save();

        return response()->json(['order' => $order]);
    }

    public function driverIncomingOrders()
    {
        $orders = Order::whereIn('status', ['searching', 'accepted'])->latest()->limit(10)->get();
        return response()->json(['orders' => $orders]);
    }

    public function driverToggleOnline(Request $request)
    {
        $user = $this->resolveUser($request) ?? User::where('role', 'driver')->first();
        $user->is_online = (bool) $request->input('is_online', ! $user->is_online);
        $user->save();

        return response()->json(['is_online' => $user->is_online, 'user' => $user]);
    }

    public function driverAcceptOrder(Request $request, int $id)
    {
        $driver = $this->resolveUser($request) ?? User::where('role', 'driver')->first();
        $order = Order::findOrFail($id);
        $order->driver_id = $driver?->id;
        $order->driver_name = $driver?->name ?? 'Budi Santoso';
        $order->status = 'accepted';
        $order->save();

        return response()->json(['order' => $order]);
    }

    public function driverPayout(Request $request)
    {
        $driver = $this->resolveUser($request) ?? User::where('role', 'driver')->first();
        $amount = $driver->wallet_balance;
        $driver->wallet_balance = 0;
        $driver->save();

        return response()->json([
            'withdrawn_amount' => $amount,
            'wallet_balance' => 0,
            'bank_name' => $driver->bank_name,
            'bank_account_number' => $driver->bank_account_number,
        ]);
    }

    public function driverUpdateBank(Request $request)
    {
        $driver = $this->resolveUser($request) ?? User::where('role', 'driver')->first();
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
        if (! $driver) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        $driver->driver_status = 'closed';
        $driver->is_online = false;
        $driver->is_active = false;
        $driver->api_token = null;
        $driver->save();

        return response()->json(['message' => 'Akun mitra telah ditutup permanen.']);
    }
}
