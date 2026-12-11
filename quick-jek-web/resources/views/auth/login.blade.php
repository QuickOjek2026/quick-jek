@extends('layouts.app')

@section('title', 'Login & Daftar — Quick Jek Web Portal')

@section('content')
<section class="flex-1 py-6 px-3 sm:px-6 flex flex-col items-center justify-center animate-fade-in">
    <div class="w-full max-w-4xl bg-white rounded-[32px] shadow-soft border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">

        <!-- Left Branding Banner (Blue & Yellow Theme) -->
        <div class="lg:col-span-5 bg-gradient-to-br from-[#0057D9] via-[#0B63F6] to-[#081B3A] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div class="relative z-10">
                <div class="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm px-3 py-1.5 rounded-2xl border border-white/15 mb-6">
                    <div class="w-7 h-7 rounded-lg bg-white flex items-center justify-center overflow-hidden p-0.5">
                        <img src="{{ asset('images/quick-jek-logo.jpg') }}" alt="Quick Jek" class="w-full h-full object-contain">
                    </div>
                    <span class="font-extrabold text-sm">Quick <span class="text-[#FFC700]">Jek</span> ID</span>
                </div>

                <h1 class="text-2xl sm:text-3xl font-extrabold leading-tight">
                    Satu Aplikasi untuk <span class="text-[#FFC700]">Perjalanan & Kiriman</span> Anda.
                </h1>
                <p class="text-xs sm:text-sm text-blue-100 mt-3 leading-relaxed">
                    Kelola operasional Ojek Motor, Ojek Mobil, serta Kirim Paket & Makanan secara real-time dengan Google Maps terintegrasi.
                </p>
            </div>

            <!-- Highlight Cards -->
            <div class="relative z-10 mt-8 space-y-2.5">
                <div class="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10 flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-[#FFC700] text-[#0F172A] flex items-center justify-center shrink-0">
                        <i data-lucide="fingerprint" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-xs font-extrabold text-white">Login Cepat Biometrik</p>
                        <p class="text-[11px] text-blue-100">Sidik jari & Face ID terenkripsi</p>
                    </div>
                </div>
                <div class="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10 flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-blue-400/20 text-[#FFC700] flex items-center justify-center shrink-0">
                        <i data-lucide="layers" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-xs font-extrabold text-white">4 Role Terintegrasi</p>
                        <p class="text-[11px] text-blue-100">Web: Admin & Super Admin • Mobile: Penumpang & Driver</p>
                    </div>
                </div>
            </div>

            <div class="w-48 h-48 rounded-full bg-[#FFC700]/15 absolute -right-14 -bottom-14 blur-xl"></div>
        </div>

        <!-- Right Auth Forms (Login & Register Tabs) -->
        <div class="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <!-- Tab Switcher -->
            <div class="grid grid-cols-2 bg-slate-100 p-1.5 rounded-2xl mb-6">
                <button type="button" onclick="switchAuthTab('login')" id="auth-tab-btn-login" class="py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#0057D9] text-white shadow-sm transition">
                    Masuk (Login)
                </button>
                <button type="button" onclick="switchAuthTab('register')" id="auth-tab-btn-register" class="py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-[#0F172A] transition">
                    Mendaftar Admin
                </button>
            </div>

            @if($errors->any())
                <div class="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                    {{ $errors->first() }}
                </div>
            @endif

            <!-- FORM 1: LOGIN -->
            <form id="auth-form-login" method="POST" action="{{ route('login.submit') }}" class="space-y-4">
                @csrf
                <div>
                    <label class="block text-xs font-extrabold text-slate-700 mb-1.5">Masuk Portal Web Sebagai Role</label>
                    <div class="grid grid-cols-2 gap-2">
                        <label class="cursor-pointer">
                            <input type="radio" name="loginRole" value="admin" checked onchange="syncDemoEmail('admin')" class="peer sr-only">
                            <div class="text-center py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 peer-checked:bg-[#EBF3FF] peer-checked:border-[#0057D9] peer-checked:text-[#0057D9] transition flex items-center justify-center gap-1.5">
                                <i data-lucide="shield-check" class="w-4 h-4"></i>
                                <span>Admin Operasional</span>
                            </div>
                        </label>
                        <label class="cursor-pointer">
                            <input type="radio" name="loginRole" value="superadmin" onchange="syncDemoEmail('superadmin')" class="peer sr-only">
                            <div class="text-center py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 peer-checked:bg-[#EBF3FF] peer-checked:border-[#0057D9] peer-checked:text-[#0057D9] transition flex items-center justify-center gap-1.5">
                                <i data-lucide="crown" class="w-4 h-4"></i>
                                <span>Super Admin</span>
                            </div>
                        </label>
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-extrabold text-slate-700 mb-1">Email atau Nomor HP</label>
                    <div class="relative">
                        <i data-lucide="mail" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                        <input type="text" id="login-identifier" name="identifier" required value="{{ old('identifier', 'anisa@quickjek.id') }}" placeholder="anisa@quickjek.id" class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                </div>

                <div>
                    <div class="flex justify-between items-center mb-1">
                        <label class="text-xs font-extrabold text-slate-700">Password</label>
                        <button type="button" onclick="showToast('Tautan reset password dikirim ke email Anda', 'info')" class="text-[11px] font-bold text-[#0057D9] hover:underline">Lupa Password?</button>
                    </div>
                    <div class="relative">
                        <i data-lucide="lock" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                        <input type="password" id="login-password" name="password" required value="password123" placeholder="••••••••" class="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0057D9]">
                        <button type="button" onclick="togglePasswordVisibility('login-password')" class="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>

                <div class="pt-1 flex flex-col sm:flex-row gap-2.5">
                    <button type="submit" class="flex-1 py-3 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-[#0057D9]/25 transition flex items-center justify-center gap-2">
                        <span>Masuk Sekarang</span>
                        <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </button>
                    <button type="button" onclick="triggerBiometricLogin()" class="py-3 px-4 rounded-xl bg-[#FFC700] hover:bg-[#FACC15] text-[#0F172A] font-extrabold text-xs sm:text-sm shadow-md shadow-[#FFC700]/30 transition flex items-center justify-center gap-2">
                        <i data-lucide="fingerprint" class="w-4 h-4"></i>
                        <span>Login Biometrik</span>
                    </button>
                </div>

                <div class="bg-[#EBF3FF]/70 border border-blue-200/80 rounded-2xl p-3 text-[11px] text-slate-600">
                    <p class="font-extrabold text-[#0057D9] mb-1">Akun Demo Quick Jek:</p>
                    <p>• Admin: <strong>anisa@quickjek.id</strong> | Super Admin: <strong>superadmin@quickjek.id</strong> (pw: <code>password123</code>)</p>
                    <p>• Mobile Penumpang & Driver berjalan di aplikasi React Native terpisah.</p>
                </div>
            </form>

            <!-- FORM 2: REGISTER ADMIN -->
            <form id="auth-form-register" method="POST" action="{{ route('register.submit') }}" class="hidden space-y-3.5">
                @csrf
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
                        <input type="text" name="name" required placeholder="Contoh: Hendra Wijaya" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Nomor HP (WhatsApp)</label>
                        <input type="tel" name="phone" required placeholder="0812-3456-7890" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Alamat Email</label>
                        <input type="email" name="email" required placeholder="admin@quickjek.id" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Wilayah Operasional</label>
                        <select name="region" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:outline-none focus:border-[#0057D9]">
                            <option value="Jabodetabek">Jabodetabek</option>
                            <option value="Bandung Raya">Bandung Raya</option>
                            <option value="Surabaya & Malang">Surabaya & Malang</option>
                            <option value="Bali & Lombok">Bali & Lombok</option>
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Password</label>
                        <input type="password" name="password" required placeholder="Minimal 6 karakter" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Konfirmasi Password</label>
                        <input type="password" name="password_confirmation" required placeholder="Ulangi password" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                </div>

                <button type="submit" class="w-full py-3 rounded-xl bg-[#FFC700] hover:bg-[#FACC15] text-[#0F172A] font-extrabold text-xs sm:text-sm shadow-md shadow-[#FFC700]/30 transition flex items-center justify-center gap-2">
                    <i data-lucide="user-plus" class="w-4 h-4"></i>
                    <span>Daftar Akun Admin Sekarang</span>
                </button>
            </form>
        </div>
    </div>
</section>

<!-- Biometric Scanner Modal -->
<div id="modal-biometric" class="hidden fixed inset-0 bg-[#081B3A]/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl animate-fade-in">
        <div class="w-20 h-20 mx-auto rounded-3xl bg-[#EBF3FF] border-2 border-[#0057D9] flex items-center justify-center relative overflow-hidden mb-4">
            <i data-lucide="fingerprint" class="w-11 h-11 text-[#0057D9]"></i>
            <div class="absolute inset-x-2 h-1 bg-[#FFC700] shadow-[0_0_8px_#FFC700] animate-scan-line"></div>
        </div>
        <h3 class="text-base font-extrabold text-[#0F172A]">Memindai Sidik Jari / Face ID...</h3>
        <p class="text-xs text-slate-500 mt-1.5">Autentikasi biometrik Quick Jek sedang diverifikasi.</p>
    </div>
</div>
@endsection

@push('scripts')
<script>
    function switchAuthTab(tab) {
        const loginForm = document.getElementById('auth-form-login');
        const regForm = document.getElementById('auth-form-register');
        const btnLogin = document.getElementById('auth-tab-btn-login');
        const btnReg = document.getElementById('auth-tab-btn-register');

        if (tab === 'login') {
            loginForm.classList.remove('hidden');
            regForm.classList.add('hidden');
            btnLogin.className = 'py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#0057D9] text-white shadow-sm transition';
            btnReg.className = 'py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-[#0F172A] transition';
        } else {
            loginForm.classList.add('hidden');
            regForm.classList.remove('hidden');
            btnReg.className = 'py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#0057D9] text-white shadow-sm transition';
            btnLogin.className = 'py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-[#0F172A] transition';
        }
    }

    function syncDemoEmail(role) {
        const input = document.getElementById('login-identifier');
        input.value = role === 'superadmin' ? 'superadmin@quickjek.id' : 'anisa@quickjek.id';
    }

    function togglePasswordVisibility(id) {
        const el = document.getElementById(id);
        el.type = el.type === 'password' ? 'text' : 'password';
    }

    function triggerBiometricLogin() {
        const role = document.querySelector('input[name="loginRole"]:checked').value;
        document.getElementById('modal-biometric').classList.remove('hidden');
        lucide.createIcons();
        setTimeout(() => {
            window.location.href = `/switch-role/${role}`;
        }, 1100);
    }
</script>
@endpush
