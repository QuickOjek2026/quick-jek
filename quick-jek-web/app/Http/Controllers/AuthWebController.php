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
        ]);

        $identifier = trim($request->identifier);
        $user = User::where('email', $identifier)
            ->orWhere('phone', $identifier)
            ->first();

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

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('info', 'Anda telah keluar dari portal Quick Jek.');
    }
}
