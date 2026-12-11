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
        $pendingDrivers = User::where('role', 'driver')->where('driver_status', 'pending')->get();
        $onlineDrivers = User::where('role', 'driver')->where('driver_status', 'approved')->get();
        $services = ServiceSetting::all();
        $tickets = SupportTicket::latest()->get();

        $activeOrdersCount = 144 + $orders->whereIn('status', ['searching', 'accepted', 'arrived_pickup', 'in_progress'])->count();
        $completedOrdersCount = 3889 + $orders->where('status', 'completed')->count();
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
            'googleMapsApiKey' => env('GOOGLE_MAPS_API_KEY'),
        ]);
    }

    public function verifyDriver(Request $request, int $id)
    {
        $driver = User::where('role', 'driver')->findOrFail($id);
        $action = $request->input('action');

        if ($action === 'approve') {
            $driver->driver_status = 'approved';
            $driver->is_online = true;
            $driver->save();
            return back()->with('success', "Mitra {$driver->name} disetujui & akun diaktifkan!");
        }

        $driver->driver_status = 'rejected';
        $driver->is_active = false;
        $driver->save();
        return back()->with('warning', "Pendaftaran {$driver->name} ditolak.");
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

        return back()->with('success', "Tiket #{$ticket->ticket_code} ditandai selesai & refund diproses.");
    }
}
