<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\ServiceSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class SuperAdminDashboardController extends Controller
{
    public function index()
    {
        $services = ServiceSetting::all()->keyBy('service_key');
        $admins = User::where('role', 'admin')->latest()->get();
        $activeOrders = Order::whereIn('status', ['searching', 'accepted', 'in_progress'])->get();

        return view('superadmin.dashboard', [
            'services' => $services,
            'admins' => $admins,
            'activeAdminsCount' => $admins->where('is_active', true)->count(),
            'activeOrders' => $activeOrders,
            'googleMapsApiKey' => env('GOOGLE_MAPS_API_KEY'),
        ]);
    }

    public function updateCommissions(Request $request)
    {
        $request->validate([
            'comm_motor' => 'required|integer|min:5|max:40',
            'comm_mobil' => 'required|integer|min:5|max:40',
            'comm_paket' => 'required|integer|min:5|max:40',
        ]);

        ServiceSetting::where('service_key', 'motor')->update(['commission_percent' => $request->comm_motor]);
        ServiceSetting::where('service_key', 'mobil')->update(['commission_percent' => $request->comm_mobil]);
        ServiceSetting::where('service_key', 'paket_makanan')->update(['commission_percent' => $request->comm_paket]);

        return back()->with('success', "Komisi diperbarui: Motor {$request->comm_motor}%, Mobil {$request->comm_mobil}%, Paket & Makanan {$request->comm_paket}%");
    }

    public function storeAdmin(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'region' => 'required|string|max:120',
        ]);

        User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'region' => $request->region,
            'is_active' => true,
        ]);

        return back()->with('success', "Admin baru ({$request->name}) berhasil ditambahkan!");
    }

    public function toggleAdmin(int $id)
    {
        $admin = User::where('role', 'admin')->findOrFail($id);
        $admin->is_active = ! $admin->is_active;
        $admin->save();

        $statusText = $admin->is_active ? 'Aktif' : 'Nonaktif';
        return back()->with('info', "Status akun {$admin->name} diubah menjadi {$statusText}.");
    }
}
