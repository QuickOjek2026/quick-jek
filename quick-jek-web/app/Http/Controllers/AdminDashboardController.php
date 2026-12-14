<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\ServiceSetting;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function index()
    {
        $orders = Order::latest()->get();
        $pendingDrivers = User::whereIn('role', ['customer', 'driver'])->where('driver_status', 'pending')->latest()->get();
        $onlineDrivers = User::where('role', 'driver')->where('driver_status', 'approved')->where('is_online', true)->get();
        $services = ServiceSetting::all();
        $tickets = SupportTicket::latest()->get();

        $activeOrdersCount = $orders->whereIn('status', ['searching', 'accepted', 'arrived_pickup', 'in_progress'])->count();
        $completedOrdersCount = $orders->where('status', 'completed')->count();
        $openTicketsCount = $tickets->where('status', 'open')->count();

        return view('admin.dashboard', [
            'orders' => $orders,
            'pendingDrivers' => $pendingDrivers,
            'onlineDrivers' => $onlineDrivers,
            'services' => $services,
            'tickets' => $tickets,
            'activeOrdersCount' => $activeOrdersCount,
            'completedOrdersCount' => $completedOrdersCount,
            'openTicketsCount' => $openTicketsCount,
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
        return back()->with('success', 'Tarif dasar 3 layanan wilayah berhasil diperbarui!');
    }

    public function resolveTicket(int $id)
    {
        $ticket = SupportTicket::findOrFail($id);
        $ticket->status = 'resolved';
        $ticket->save();

        return back()->with('success', "Tiket #{$ticket->ticket_code} ditandai selesai.");
    }
}
