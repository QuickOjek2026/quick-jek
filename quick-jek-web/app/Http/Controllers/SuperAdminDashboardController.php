<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Promo;
use App\Models\ServiceSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class SuperAdminDashboardController extends Controller
{
    public function index()
    {
        if (auth()->user()->role !== 'superadmin') {
            return redirect()->route('admin.dashboard');
        }

        $services = ServiceSetting::all()->keyBy('service_key');
        $admins = User::where('role', 'admin')->latest()->get();
        $promos = Promo::latest()->get();
        $totalUsers = User::whereIn('role', ['customer', 'driver'])->count();
        $totalGmv = Order::where('status', 'completed')->sum('fare');
        $activeOrders = Order::whereIn('status', ['searching', 'accepted', 'arrived_pickup', 'in_progress'])->get();

        return view('superadmin.dashboard', [
            'services' => $services,
            'admins' => $admins,
            'promos' => $promos,
            'activeAdminsCount' => $admins->where('is_active', true)->count(),
            'totalUsers' => $totalUsers,
            'totalGmv' => $totalGmv,
            'activeOrders' => $activeOrders,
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
            'email' => 'required|email',
            'password' => 'required|string|min:6',
            'region' => 'required|string|max:120',
        ]);

        $email = strtolower(trim($request->email));
        if (User::where('role', 'admin')->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return back()->with('warning', 'Email ini sudah digunakan oleh akun Admin lain.');
        }

        User::create([
            'name' => $request->name,
            'email' => $email,
            'password' => Hash::make($request->password),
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

    public function storePromo(Request $request)
    {
        $request->validate([
            'code' => 'required|string|max:50|unique:promos,code',
            'title' => 'required|string|max:150',
            'discount_percent' => 'required|integer|min:1|max:90',
            'max_discount' => 'required|integer|min:1000',
        ]);

        Promo::create([
            'code' => strtoupper(trim($request->code)),
            'title' => $request->title,
            'description' => $request->description,
            'discount_percent' => $request->discount_percent,
            'max_discount' => $request->max_discount,
            'is_active' => true,
        ]);

        return back()->with('success', 'Kode promo ' . strtoupper($request->code) . ' berhasil ditambahkan & diaktifkan!');
    }

    public function togglePromo(int $id)
    {
        $promo = Promo::findOrFail($id);
        $promo->is_active = ! $promo->is_active;
        $promo->save();

        $statusText = $promo->is_active ? 'Aktif (ditampilkan ke penumpang)' : 'Nonaktif (disembunyikan)';
        return back()->with('info', "Kode promo {$promo->code} kini {$statusText}.");
    }

    public function deletePromo(int $id)
    {
        $promo = Promo::findOrFail($id);
        $code = $promo->code;
        $promo->delete();

        return back()->with('warning', "Kode promo {$code} telah dihapus.");
    }
}
