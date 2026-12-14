@extends('layouts.app')

@section('title', 'Masuk — Quick Jek Web Portal')

@section('content')
<section class="flex-1 py-6 px-3 sm:px-6 flex flex-col items-center justify-center">
    <div class="w-full max-w-4xl bg-white rounded-[32px] shadow-soft border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">

        <!-- Left Branding Banner -->
        <div class="lg:col-span-5 bg-gradient-to-br from-[#0057D9] via-[#0B63F6] to-[#081B3A] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div class="relative z-10">
                <div class="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm px-3 py-1.5 rounded-2xl border border-white/15 mb-6">
                    <div class="w-7 h-7 rounded-lg bg-white flex items-center justify-center overflow-hidden p-0.5">
                        <img src="{{ asset('images/quick-jek-logo.jpg') }}" alt="Quick Jek" class="w-full h-full object-contain">
                    </div>
                    <span class="font-extrabold text-sm">Quick <span class="text-[#FFC700]">Jek</span> ID</span>
                </div>

                <h1 class="text-2xl sm:text-3xl font-extrabold leading-tight">
                    Kendali Operasional <span class="text-[#FFC700]">Quick Jek</span> Terpadu.
                </h1>
                <p class="text-xs sm:text-sm text-blue-100 mt-3 leading-relaxed">
                    Pantau perjalanan Ojek Motor, Ojek Mobil, Kirim Paket & Makanan, verifikasi mitra driver, tarif wilayah, dan kode promo secara real-time.
                </p>
            </div>

            <div class="relative z-10 mt-8 space-y-2.5">
                <div class="bg-white/10 rounded-2xl p-3 border border-white/10 flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-[#FFC700] text-[#0F172A] flex items-center justify-center shrink-0">
                        <i data-lucide="shield-check" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-xs font-extrabold text-white">Akses Khusus Pengelola</p>
                        <p class="text-[11px] text-blue-100">Admin Operasional & Super Admin</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Right Production Login Form -->
        <div class="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div class="mb-6">
                <h2 class="text-xl font-extrabold text-[#0F172A]">Masuk Portal Web</h2>
                <p class="text-xs text-slate-500 mt-1">Gunakan akun Super Admin atau Admin Wilayah yang terdaftar.</p>
            </div>

            @if($errors->any())
                <div class="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                    {{ $errors->first() }}
                </div>
            @endif

            <form method="POST" action="{{ route('login.submit') }}" class="space-y-4">
                @csrf
                <div>
                    <label class="block text-xs font-extrabold text-slate-700 mb-1">Email atau Nomor HP</label>
                    <div class="relative">
                        <i data-lucide="mail" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                        <input type="text" name="identifier" required value="{{ old('identifier') }}" placeholder="Masukkan email terdaftar" class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0057D9]">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-extrabold text-slate-700 mb-1">Password</label>
                    <div class="relative">
                        <i data-lucide="lock" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                        <input type="password" id="login-password" name="password" required placeholder="••••••••" class="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0057D9]">
                        <button type="button" onclick="togglePasswordVisibility('login-password')" class="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>

                <button type="submit" class="w-full py-3 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white font-extrabold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2">
                    <span>Masuk Sekarang</span>
                    <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </button>
            </form>
        </div>
    </div>
</section>
@endsection

@push('scripts')
<script>
    function togglePasswordVisibility(id) {
        const el = document.getElementById(id);
        el.type = el.type === 'password' ? 'text' : 'password';
    }
</script>
@endpush
