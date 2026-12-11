<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class AuthWebController extends Controller
{
    public function showAuth()
    {
        return view('auth.login');
    }

    public function login(Request $request)
    {
        $request->validate([
            'identifier' => 'required|string',
            'password' => 'required|string',
            'loginRole' => 'required|in:admin,superadmin',
        ]);

        $user = User::where('email', $request->identifier)
            ->orWhere('phone', $request->identifier)
            ->first();

        // Allow demo quick login by role if user leaves default email
        if (! $user) {
            $user = User::where('role', $request->loginRole)->first();
        }

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return back()->with('error', 'Email/Nomor HP atau password tidak cocok.')->withInput();
        }

        if (! in_array($user->role, ['admin', 'superadmin'])) {
            return back()->with('error', 'Portal Web khusus untuk Admin & Super Admin. Gunakan Aplikasi Mobile Quick Jek untuk Penumpang & Driver.')->withInput();
        }

        if (! $user->is_active) {
            return back()->with('error', 'Akun admin Anda sedang dinonaktifkan oleh Super Admin.')->withInput();
        }

        Auth::login($user);
        $request->session()->regenerate();

        return $user->role === 'superadmin'
            ? redirect()->route('superadmin.dashboard')->with('success', 'Berhasil masuk sebagai Super Admin!')
            : redirect()->route('admin.dashboard')->with('success', 'Berhasil masuk sebagai Admin Operasional!');
    }

    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:30',
            'password' => 'required|string|min:6|confirmed',
            'region' => 'nullable|string|max:100',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'role' => 'admin',
            'region' => $request->input('region', 'Jabodetabek'),
            'is_active' => true,
        ]);

        Auth::login($user);

        return redirect()->route('admin.dashboard')->with('success', "Pendaftaran Admin {$user->name} berhasil!");
    }

    public function quickSwitch(string $role)
    {
        if (! in_array($role, ['admin', 'superadmin'])) {
            return redirect()->route('login');
        }
        $user = User::where('role', $role)->where('is_active', true)->firstOrFail();
        Auth::login($user);

        return $role === 'superadmin'
            ? redirect()->route('superadmin.dashboard')->with('success', 'Beralih ke tampilan Super Admin Pusat.')
            : redirect()->route('admin.dashboard')->with('success', 'Beralih ke tampilan Admin Operasional.');
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('info', 'Anda telah keluar dari portal Quick Jek.');
    }
}
