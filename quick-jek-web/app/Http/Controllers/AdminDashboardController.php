<?php

namespace App\Http\Controllers;

use App\Models\AppSetting;
use App\Models\ChatMessage;
use App\Models\MapPoint;
use App\Models\Order;
use App\Models\ServiceSetting;
use App\Models\SupportTicket;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminDashboardController extends Controller
{
    public function index(Request $request)
    {
        $orders = Order::latest()->get();
        $pendingDrivers = User::whereIn('role', ['customer', 'driver'])->where('driver_status', 'pending')->latest()->get();
        $onlineDrivers = User::where('role', 'driver')->where('driver_status', 'approved')->where('is_online', true)->get();
        $services = ServiceSetting::all();
        $tickets = SupportTicket::latest()->get();
        $topups = TopupRequest::latest()->get();
        $mapPoints = MapPoint::latest()->get();
        $managedUsers = User::whereIn('role', ['customer', 'driver'])->latest()->get();

        // #8: Wallet history filters (default: today)
        $today = now()->toDateString();
        $wfType = $request->query('wf_type', 'all');
        $wfUser = $request->query('wf_user', '');
        $wfStart = $request->query('wf_start', $today);
        $wfEnd = $request->query('wf_end', $today);

        $wQuery = WalletTransaction::latest();
        if (in_array($wfType, ['credit', 'debit'])) {
            $wQuery->where('type', $wfType);
        }
        if ($wfUser !== '' && is_numeric($wfUser)) {
            $wQuery->where('user_id', (int) $wfUser);
        }
        if ($wfStart) {
            $wQuery->whereDate('created_at', '>=', $wfStart);
        }
        if ($wfEnd) {
            $wQuery->whereDate('created_at', '<=', $wfEnd);
        }
        $walletTransactions = $wQuery->limit(200)->get();

        // #9: Financial chart metrics
        $totalMoneyIn = (int) WalletTransaction::where('type', 'credit')->sum('amount');
        $totalMoneyOut = (int) WalletTransaction::where('type', 'debit')->sum('amount');
        $completedOrders = $orders->where('status', 'completed');
        $totalOrderRevenue = (int) $completedOrders->sum('fare');
        $serviceRates = $services->keyBy('service_key');
        $totalCommission = 0;
        foreach ($completedOrders as $co) {
            $pct = $serviceRates->get($co->service_type)?->commission_percent ?? 15;
            $totalCommission += (int) round(($co->fare ?? 0) * ($pct / 100));
        }

        // #5: Ticket 3-way dispute messages grouped by ticket_id (stored in order_id for room_type='ticket')
        $ticketChats = ChatMessage::where('room_type', 'ticket')
            ->orderBy('id', 'asc')
            ->get()
            ->groupBy('order_id');

        // Group support chat messages by user_id
        $supportMessages = ChatMessage::where('room_type', 'support')
            ->orderBy('id', 'asc')
            ->get()
            ->groupBy('user_id');

        $supportThreads = [];
        foreach ($supportMessages as $uid => $msgs) {
            $u = User::find($uid);
            $supportThreads[] = [
                'user_id' => $uid,
                'user_name' => $u?->name ?? ($msgs->first()?->sender_name ?? 'Pengguna #' . $uid),
                'user_role' => $u?->role ?? 'customer',
                'user_phone' => $u?->phone ?? '-',
                'messages' => $msgs,
                'last_at' => $msgs->last()?->created_at,
            ];
        }
        usort($supportThreads, fn ($a, $b) => ($b['last_at']?->timestamp ?? 0) <=> ($a['last_at']?->timestamp ?? 0));

        $activeOrdersCount = $orders->whereIn('status', ['searching', 'accepted', 'arrived_pickup', 'in_progress'])->count();
        $completedOrdersCount = $orders->where('status', 'completed')->count();
        $openTicketsCount = $tickets->where('status', 'open')->count();
        $pendingTopupsCount = $topups->where('status', 'pending')->count();
        $topupQrImage = AppSetting::getValue('topup_qris_image');
        $topupQrLabel = AppSetting::getValue('topup_qris_label', 'QRIS Resmi Quick Jek');
        $orderOfferTimeoutMinutes = (int) AppSetting::getValue('order_offer_timeout_minutes', '5');
        $driverNoChatCancelMinutes = (int) AppSetting::getValue('driver_no_chat_cancel_minutes', '5');
        $maxDriverPhotoKb = (int) AppSetting::getValue('max_driver_photo_kb', '1024');
        $appFeeEnabled = AppSetting::getValue('app_fee_enabled', '0') === '1';
        $appFeeAmount = (int) AppSetting::getValue('app_fee_amount', '2000');

        return view('admin.dashboard', [
            'orders' => $orders,
            'pendingDrivers' => $pendingDrivers,
            'onlineDrivers' => $onlineDrivers,
            'managedUsers' => $managedUsers,
            'walletTransactions' => $walletTransactions,
            'wfType' => $wfType,
            'wfUser' => $wfUser,
            'wfStart' => $wfStart,
            'wfEnd' => $wfEnd,
            'totalMoneyIn' => $totalMoneyIn,
            'totalMoneyOut' => $totalMoneyOut,
            'totalCommission' => $totalCommission,
            'totalOrderRevenue' => $totalOrderRevenue,
            'ticketChats' => $ticketChats,
            'services' => $services,
            'tickets' => $tickets,
            'topups' => $topups,
            'mapPoints' => $mapPoints,
            'supportThreads' => $supportThreads,
            'activeOrdersCount' => $activeOrdersCount,
            'completedOrdersCount' => $completedOrdersCount,
            'openTicketsCount' => $openTicketsCount,
            'pendingTopupsCount' => $pendingTopupsCount,
            'topupQrImage' => $topupQrImage,
            'topupQrLabel' => $topupQrLabel,
            'orderOfferTimeoutMinutes' => $orderOfferTimeoutMinutes,
            'driverNoChatCancelMinutes' => $driverNoChatCancelMinutes,
            'maxDriverPhotoKb' => $maxDriverPhotoKb,
            'appFeeEnabled' => $appFeeEnabled,
            'appFeeAmount' => $appFeeAmount,
        ]);
    }

    public function verifyDriver(Request $request, int $id)
    {
        $user = User::whereIn('role', ['customer', 'driver'])->findOrFail($id);
        $action = $request->input('action');
        $roleLabel = $user->role === 'driver' ? 'Mitra Driver' : 'Penumpang';

        if ($action === 'approve') {
            $user->driver_status = 'approved';
            $user->is_active = true;
            $user->save();
            return back()->with('success', "{$roleLabel} {$user->name} telah di-ACC & akun diaktifkan!");
        }

        $user->driver_status = 'rejected';
        $user->is_active = false;
        $user->save();
        return back()->with('warning', "Pendaftaran {$roleLabel} {$user->name} ditolak.");
    }

    public function updateTariffs(Request $request)
    {
        foreach (['motor', 'mobil', 'paket_makanan'] as $key) {
            if ($request->has("rate_{$key}")) {
                ServiceSetting::where('service_key', $key)->update([
                    'rate_per_km' => (int) $request->input("rate_{$key}"),
                    'min_fare' => (int) $request->input("min_{$key}"),
                ]);
            }
        }
        return back()->with('success', 'Tarif dasar 3 layanan wilayah berhasil diperbarui!')->with('active_tab', 'tariffs');
    }

    public function updateOrderTimeout(Request $request)
    {
        $request->validate([
            'minutes' => 'required|integer|min:1|max:60',
        ]);
        AppSetting::setValue('order_offer_timeout_minutes', (string) (int) $request->minutes);
        return back()->with('success', "Waktu batas penerimaan order ke driver diatur secara global menjadi {$request->minutes} menit!")
            ->with('active_tab', 'tariffs');
    }

    public function resolveTicket(int $id)
    {
        $ticket = SupportTicket::findOrFail($id);
        $ticket->status = 'resolved';
        $ticket->save();

        return back()->with('success', "Tiket #{$ticket->ticket_code} ditandai selesai.")->with('active_tab', 'tickets');
    }

    public function approveTopup(int $id)
    {
        $topup = TopupRequest::findOrFail($id);
        if ($topup->status !== 'pending') {
            return back()->with('warning', 'Permintaan Top Up ini sudah diproses sebelumnya.')->with('active_tab', 'topups');
        }

        $user = User::find($topup->user_id);
        if ($user) {
            $user->wallet_balance += $topup->amount;
            $user->save();
            WalletTransaction::record($user, 'credit', $topup->amount, 'Top Up QuickPay Disetujui Admin');
        }

        $topup->status = 'approved';
        $topup->admin_note = 'Dikonfirmasi oleh ' . auth()->user()->name;
        $topup->processed_at = now();
        $topup->save();

        return back()->with('success', 'Top Up Rp ' . number_format($topup->amount, 0, ',', '.') . " untuk {$topup->user_name} berhasil dikonfirmasi & saldo ditambahkan!")
            ->with('active_tab', 'topups');
    }

    public function rejectTopup(Request $request, int $id)
    {
        $topup = TopupRequest::findOrFail($id);
        if ($topup->status !== 'pending') {
            return back()->with('warning', 'Permintaan Top Up ini sudah diproses sebelumnya.')->with('active_tab', 'topups');
        }

        $topup->status = 'rejected';
        $topup->admin_note = $request->input('admin_note', 'Ditolak oleh ' . auth()->user()->name);
        $topup->processed_at = now();
        $topup->save();

        return back()->with('warning', "Permintaan Top Up {$topup->user_name} ditolak.")
            ->with('active_tab', 'topups');
    }

    public function updateTopupQr(Request $request)
    {
        $request->validate([
            'qr_label' => 'nullable|string|max:150',
            'qr_file' => 'nullable|image|max:4096',
            'qr_base64' => 'nullable|string',
        ]);

        if ($request->filled('qr_label')) {
            AppSetting::setValue('topup_qris_label', trim($request->qr_label));
        }

        if ($request->hasFile('qr_file')) {
            $file = $request->file('qr_file');
            $mime = $file->getMimeType() ?: 'image/png';
            $b64 = base64_encode(file_get_contents($file->getRealPath()));
            AppSetting::setValue('topup_qris_image', "data:{$mime};base64,{$b64}");
        } elseif ($request->filled('qr_base64')) {
            AppSetting::setValue('topup_qris_image', $request->qr_base64);
        }

        return back()->with('success', 'QR Code Pembayaran Statis berhasil disimpan & langsung tampil di aplikasi Penumpang!')
            ->with('active_tab', 'topups');
    }

    public function replySupportChat(Request $request, int $userId)
    {
        $request->validate([
            'message' => 'required|string|max:1000',
        ]);

        ChatMessage::create([
            'room_type' => 'support',
            'order_id' => null,
            'user_id' => $userId,
            'sender_id' => auth()->id(),
            'sender_name' => auth()->user()->name . ' (Admin)',
            'sender_role' => 'admin',
            'message' => trim($request->message),
        ]);

        return back()->with('success', 'Balasan chat bantuan terkirim!')->with('active_tab', 'support');
    }

    public function storeMapPoint(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:120',
            'category' => 'nullable|string|max:60',
            'coordinates' => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
        ]);

        $clean = trim(str_replace(['(', ')'], '', $request->coordinates));
        $parts = array_map('trim', explode(',', $clean));
        if (count($parts) !== 2 || ! is_numeric($parts[0]) || ! is_numeric($parts[1])) {
            return back()->with('warning', 'Format koordinat tidak valid. Contoh: -6.982413810214561, 112.52537536282325')
                ->with('active_tab', 'mappoints');
        }

        $lat = (float) $parts[0];
        $lng = (float) $parts[1];
        if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
            return back()->with('warning', 'Nilai latitude (-90..90) atau longitude (-180..180) di luar jangkauan.')
                ->with('active_tab', 'mappoints');
        }

        MapPoint::create([
            'name' => trim($request->name),
            'category' => $request->input('category', 'Umum'),
            'latitude' => $lat,
            'longitude' => $lng,
            'description' => $request->description,
        ]);

        return back()->with('success', "Titik poin '{$request->name}' ({$lat}, {$lng}) berhasil ditambahkan ke peta!")->with('active_tab', 'mappoints');
    }

    public function deleteMapPoint(int $id)
    {
        $point = MapPoint::findOrFail($id);
        $name = $point->name;
        $point->delete();

        return back()->with('success', "Titik poin '{$name}' berhasil dihapus.")->with('active_tab', 'mappoints');
    }

    public function updateAppFee(Request $request)
    {
        $request->validate([
            'amount' => 'required|integer|min:0|max:50000',
        ]);
        $enabled = $request->boolean('enabled');
        AppSetting::setValue('app_fee_enabled', $enabled ? '1' : '0');
        AppSetting::setValue('app_fee_amount', (string) (int) $request->amount);

        return back()->with('success', $enabled
            ? 'Biaya aplikasi penumpang diaktifkan: Rp ' . number_format((int) $request->amount, 0, ',', '.')
            : 'Biaya aplikasi penumpang dinonaktifkan.')
            ->with('active_tab', 'tariffs');
    }

    public function toggleUserActive(int $id)
    {
        $user = User::whereIn('role', ['customer', 'driver'])->findOrFail($id);
        $user->is_active = ! $user->is_active;
        if (! $user->is_active) {
            $user->api_token = null;
            $user->is_online = false;
        }
        $user->save();

        return back()->with('success', $user->is_active ? "Akun {$user->name} diaktifkan." : "Akun {$user->name} dinonaktifkan.")
            ->with('active_tab', 'users');
    }

    public function resetUserPassword(int $id)
    {
        $user = User::whereIn('role', ['customer', 'driver'])->findOrFail($id);
        $newPassword = 'QJ' . random_int(100000, 999999);
        $user->password = Hash::make($newPassword);
        $user->password_reset_requested = false;
        $user->password_reset_requested_at = null;
        $user->save();

        return back()->with('success', "Password baru untuk {$user->name} ({$user->email}): {$newPassword} — silakan berikan kepada pengguna.")
            ->with('active_tab', 'users');
    }

    public function updateDriverPhotos(Request $request, int $id)
    {
        $user = User::where('role', 'driver')->findOrFail($id);
        foreach (['driver_photo', 'ktp_photo', 'stnk_photo', 'sim_photo'] as $field) {
            if ($request->hasFile($field)) {
                $file = $request->file($field);
                $mime = $file->getMimeType() ?: 'image/jpeg';
                $b64 = base64_encode(file_get_contents($file->getRealPath()));
                $user->$field = "data:{$mime};base64,{$b64}";
            }
        }
        $user->save();

        return back()->with('success', "Foto dokumen driver {$user->name} berhasil diperbarui!")
            ->with('active_tab', 'users');
    }

    public function updateOperationalRules(Request $request)
    {
        if ($request->has('driver_no_chat_cancel_minutes')) {
            $mins = max(0, min(60, (int) $request->input('driver_no_chat_cancel_minutes')));
            AppSetting::setValue('driver_no_chat_cancel_minutes', (string) $mins);
        }
        if ($request->has('max_driver_photo_kb')) {
            $kb = max(100, min(10240, (int) $request->input('max_driver_photo_kb')));
            AppSetting::setValue('max_driver_photo_kb', (string) $kb);
        }
        return back()->with('success', 'Aturan operasional global berhasil disimpan!')->with('active_tab', 'tariffs');
    }

    public function replyTicketChat(Request $request, int $id)
    {
        $request->validate(['message' => 'required|string|max:1000']);
        $ticket = SupportTicket::findOrFail($id);

        ChatMessage::create([
            'room_type' => 'ticket',
            'order_id' => $ticket->id,
            'user_id' => $ticket->customer_id,
            'sender_id' => auth()->id(),
            'sender_name' => auth()->user()->name . ' (Admin)',
            'sender_role' => 'admin',
            'message' => trim($request->message),
        ]);

        return back()->with('success', "Pesan terkirim ke Room Keluhan #{$ticket->ticket_code}!")->with('active_tab', 'tickets');
    }
}
