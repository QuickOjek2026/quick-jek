@extends('layouts.app')

@section('title', 'Admin Operasional — Quick Jek')

@section('content')
<section class="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6">
    <div class="flex flex-col lg:flex-row gap-6">

        <!-- Admin Sidebar -->
        <aside class="w-full lg:w-64 shrink-0">
            <div class="bg-white rounded-3xl p-4 shadow-soft border border-slate-200/70">
                <div class="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
                    <div class="w-10 h-10 rounded-2xl bg-[#0057D9] text-[#FFC700] flex items-center justify-center">
                        <i data-lucide="shield-check" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-[10px] font-extrabold uppercase tracking-wider text-[#0057D9]">Admin Operasional</p>
                        <h2 class="text-sm font-extrabold text-[#0F172A]">Wilayah {{ auth()->user()->region ?? 'Nasional' }}</h2>
                    </div>
                </div>

                <nav class="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    <button onclick="switchAdminSection('overview')" id="adm-nav-overview" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold bg-[#0057D9] text-white whitespace-nowrap transition">
                        <i data-lucide="layout-dashboard" class="w-4 h-4"></i>
                        <span>Dashboard Operasional</span>
                    </button>
                    <button onclick="switchAdminSection('topups')" id="adm-nav-topups" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="wallet" class="w-4 h-4"></i>
                        <span>Konfirmasi Top Up ({{ $pendingTopupsCount }})</span>
                    </button>
                    <button onclick="switchAdminSection('support')" id="adm-nav-support" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="message-circle" class="w-4 h-4"></i>
                        <span>Room Chat Bantuan ({{ count($supportThreads) }})</span>
                    </button>
                    <button onclick="switchAdminSection('mappoints')" id="adm-nav-mappoints" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="map-pinned" class="w-4 h-4"></i>
                        <span>Titik Poin Peta ({{ $mapPoints->count() }})</span>
                    </button>
                    <button onclick="switchAdminSection('users')" id="adm-nav-users" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="users" class="w-4 h-4"></i>
                        <span>Kelola Akun ({{ $managedUsers->count() }})</span>
                    </button>
                    <button onclick="switchAdminSection('walletlogs')" id="adm-nav-walletlogs" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="arrow-left-right" class="w-4 h-4"></i>
                        <span>Riwayat Saldo</span>
                    </button>
                    <button onclick="switchAdminSection('tariffs')" id="adm-nav-tariffs" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="tags" class="w-4 h-4"></i>
                        <span>Tarif & 3 Layanan</span>
                    </button>
                    <button onclick="switchAdminSection('tickets')" id="adm-nav-tickets" class="adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition">
                        <i data-lucide="life-buoy" class="w-4 h-4"></i>
                        <span>Keluhan & Tiket ({{ $openTicketsCount }})</span>
                    </button>
                </nav>
            </div>
        </aside>

        <!-- Admin Main Content -->
        <div class="flex-1 space-y-6">
            <!-- Real Database KPI Cards -->
            <div class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Order Aktif Live</span>
                        <div class="w-8 h-8 rounded-xl bg-[#EBF3FF] text-[#0057D9] flex items-center justify-center"><i data-lucide="activity" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ $activeOrdersCount }}</p>
                    <span class="text-[11px] font-bold text-[#0057D9]">Real-time</span>
                </div>

                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Driver Online</span>
                        <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><i data-lucide="users" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ $onlineDrivers->count() }}</p>
                    <span class="text-[11px] font-semibold text-slate-500">Siap menerima order</span>
                </div>

                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Pesanan Selesai</span>
                        <div class="w-8 h-8 rounded-xl bg-[#EBF3FF] text-[#0057D9] flex items-center justify-center"><i data-lucide="check-circle" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ $completedOrdersCount }}</p>
                    <span class="text-[11px] font-bold text-[#0057D9]">Total transaksi selesai</span>
                </div>

                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Tiket Komplain</span>
                        <div class="w-8 h-8 rounded-xl bg-[#FFC700]/25 text-[#0F172A] flex items-center justify-center"><i data-lucide="alert-circle" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ $openTicketsCount }}</p>
                    <span class="text-[11px] font-bold text-amber-600">Menunggu penanganan</span>
                </div>
            </div>

            <!-- ADMIN SECTION 1: LIVE LEAFLET MAP, FINANCIAL CHART, MONITORING ORDERS & DRIVER VERIFICATION -->
            <div id="adm-sec-overview" class="adm-section space-y-6">

                <!-- #9: GRAFIK KEUANGAN -->
                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                                <i data-lucide="bar-chart-3" class="w-4 h-4 text-[#0057D9]"></i>
                                Grafik Keuangan Quick Jek
                            </h3>
                            <p class="text-xs text-slate-500">Ringkasan Uang Masuk, Uang Keluar, Komisi Didapatkan, dan Total Hasil Orderan</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-xs">
                        <div class="p-3 rounded-2xl bg-green-50 border border-green-100">
                            <span class="font-bold text-green-700">Uang Masuk</span>
                            <p class="text-base font-extrabold text-green-800 mt-0.5">Rp {{ number_format($totalMoneyIn, 0, ',', '.') }}</p>
                        </div>
                        <div class="p-3 rounded-2xl bg-red-50 border border-red-100">
                            <span class="font-bold text-red-700">Uang Keluar</span>
                            <p class="text-base font-extrabold text-red-800 mt-0.5">Rp {{ number_format($totalMoneyOut, 0, ',', '.') }}</p>
                        </div>
                        <div class="p-3 rounded-2xl bg-amber-50 border border-amber-100">
                            <span class="font-bold text-amber-700">Komisi Didapatkan</span>
                            <p class="text-base font-extrabold text-amber-800 mt-0.5">Rp {{ number_format($totalCommission, 0, ',', '.') }}</p>
                        </div>
                        <div class="p-3 rounded-2xl bg-[#EBF3FF] border border-blue-100">
                            <span class="font-bold text-[#0057D9]">Total Hasil Orderan</span>
                            <p class="text-base font-extrabold text-[#081B3A] mt-0.5">Rp {{ number_format($totalOrderRevenue, 0, ',', '.') }}</p>
                        </div>
                    </div>
                    <div class="w-full h-56">
                        <canvas id="admin-finance-chart"></canvas>
                    </div>
                </div>

                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                                <i data-lucide="map-pin" class="w-4 h-4 text-[#0057D9]"></i>
                                Peta Pantauan Live Order & Driver
                            </h3>
                            <p class="text-xs text-slate-500">Lokasi real-time penjemputan, tujuan, dan posisi GPS mitra driver online</p>
                        </div>
                        <span class="inline-flex items-center gap-1.5 text-[11px] font-extrabold bg-[#EBF3FF] text-[#0057D9] px-3 py-1 rounded-full w-fit">
                            <span class="w-2 h-2 rounded-full bg-[#0057D9] animate-pulse"></span>
                            Live Map Aktif
                        </span>
                    </div>
                    <div id="admin-live-map" class="w-full h-72 rounded-2xl border border-blue-100 overflow-hidden"></div>
                </div>

                <!-- Monitoring Order Live Table -->
                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A]">Monitoring Order Live</h3>
                            <p class="text-xs text-slate-500">Pantau perjalanan Ojek Motor, Mobil, serta Kirim Paket & Makanan</p>
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            <button onclick="filterAdminOrders('all')" id="adm-filter-all" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#081B3A] text-[#FFC700]">Semua</button>
                            <button onclick="filterAdminOrders('motor')" id="adm-filter-motor" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600">Ojek Motor</button>
                            <button onclick="filterAdminOrders('mobil')" id="adm-filter-mobil" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600">Ojek Mobil</button>
                            <button onclick="filterAdminOrders('paket_makanan')" id="adm-filter-paket_makanan" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600">Paket & Makanan</button>
                        </div>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase">
                                    <th class="py-3 px-3">ID Order</th>
                                    <th class="py-3 px-3">Layanan</th>
                                    <th class="py-3 px-3">Customer & Driver</th>
                                    <th class="py-3 px-3">Rute Perjalanan</th>
                                    <th class="py-3 px-3">Tarif</th>
                                    <th class="py-3 px-3">Status</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100 text-xs">
                                @forelse($orders as $ord)
                                    @php
                                        $badgeStyle = $ord->service_type === 'motor' ? 'bg-[#EBF3FF] text-[#0057D9]' :
                                                      ($ord->service_type === 'mobil' ? 'bg-blue-100 text-[#081B3A]' : 'bg-amber-100 text-amber-800');
                                        $statusStyle = $ord->status === 'completed' ? 'bg-[#EBF3FF] text-[#0057D9]' :
                                                       (in_array($ord->status, ['in_progress', 'accepted', 'arrived_pickup']) ? 'bg-[#FFC700] text-[#0F172A]' : 'bg-slate-200 text-slate-700');
                                    @endphp
                                    <tr class="order-row hover:bg-slate-50/80 transition" data-service="{{ $ord->service_type }}">
                                        <td class="py-3 px-3 font-extrabold text-[#0F172A]">#{{ $ord->order_code }}</td>
                                        <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-lg font-extrabold text-[11px] {{ $badgeStyle }}">{{ $ord->service_label }}</span></td>
                                        <td class="py-3 px-3">
                                            <p class="font-bold text-[#0F172A]">{{ $ord->customer_name }}</p>
                                            <p class="text-[11px] text-slate-400">Mitra: {{ $ord->driver_name ?? 'Menunggu konfirmasi driver' }}</p>
                                        </td>
                                        <td class="py-3 px-3 text-slate-600 font-medium">
                                            {{ $ord->pickup_address }} → {{ $ord->dropoff_address }}
                                            @if($ord->location_note)
                                                <p class="text-[11px] text-[#0057D9] font-bold mt-0.5">Patokan: {{ $ord->location_note }}</p>
                                            @endif
                                        </td>
                                        <td class="py-3 px-3 font-extrabold text-[#0F172A]">Rp {{ number_format($ord->fare, 0, ',', '.') }}</td>
                                        <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-full font-extrabold text-[10px] {{ $statusStyle }}">{{ $ord->status_label }}</span></td>
                                    </tr>
                                @empty
                                    <tr><td colspan="6" class="py-8 text-center text-slate-400 font-medium">Belum ada pesanan masuk.</td></tr>
                                @endforelse
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Driver Verification Panel -->
                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A]">Verifikasi (ACC) Pendaftaran Penumpang & Mitra Driver Baru</h3>
                            <p class="text-xs text-slate-500">Setujui (ACC) atau tolak pendaftaran akun Penumpang dan Mitra Driver dari aplikasi mobile</p>
                        </div>
                        <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-[#FFC700] text-[#0F172A]">{{ $pendingDrivers->count() }} Menunggu</span>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        @forelse($pendingDrivers as $drv)
                            <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                                <div>
                                    <div class="flex items-center justify-between mb-1.5">
                                        <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full {{ $drv->role === 'driver' ? 'bg-[#FFC700] text-[#0F172A]' : 'bg-[#0057D9] text-white' }}">
                                            {{ $drv->role === 'driver' ? 'Mitra Driver' : 'Penumpang' }}
                                        </span>
                                        <span class="text-[10px] font-extrabold bg-[#EBF3FF] text-[#0057D9] px-2 py-0.5 rounded-full">Menunggu ACC</span>
                                    </div>
                                    <h4 class="text-sm font-extrabold text-[#0F172A]">{{ $drv->name }}</h4>
                                    <p class="text-xs font-semibold text-slate-600 mt-0.5">{{ $drv->role === 'driver' ? ($drv->vehicle_type . ' • Plat: ' . ($drv->plate_number ?: '-')) : 'Akun Penumpang Quick Jek' }}</p>
                                    <p class="text-[11px] text-slate-400 mt-1">{{ $drv->phone }} • {{ $drv->email }}</p>
                                    @if($drv->role === 'driver' && ($drv->driver_photo || $drv->stnk_photo || $drv->sim_photo || $drv->ktp_photo))
                                        <div class="grid grid-cols-4 gap-1.5 mt-2.5">
                                            @foreach(['driver_photo' => 'Driver', 'stnk_photo' => 'STNK', 'sim_photo' => 'SIM', 'ktp_photo' => 'KTP'] as $field => $lbl)
                                                @if($drv->$field)
                                                    <button type="button" onclick="openProofModal(this.dataset.src)" data-src="{{ $drv->$field }}" class="text-center">
                                                        <img src="{{ $drv->$field }}" alt="{{ $lbl }}" class="w-full h-12 object-cover rounded-lg border border-slate-200">
                                                        <span class="block text-[9px] font-bold text-[#0057D9] mt-0.5">{{ $lbl }}</span>
                                                    </button>
                                                @endif
                                            @endforeach
                                        </div>
                                    @endif
                                </div>
                                <div class="grid grid-cols-2 gap-2 mt-4">
                                    <form method="POST" action="{{ route('admin.drivers.verify', $drv->id) }}">
                                        @csrf
                                        <input type="hidden" name="action" value="reject">
                                        <button type="submit" class="w-full py-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 text-xs font-bold transition">Tolak</button>
                                    </form>
                                    <form method="POST" action="{{ route('admin.drivers.verify', $drv->id) }}">
                                        @csrf
                                        <input type="hidden" name="action" value="approve">
                                        <button type="submit" class="w-full py-2 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition">Setujui</button>
                                    </form>
                                </div>
                            </div>
                        @empty
                            <div class="col-span-3 text-center py-6 text-xs text-slate-400 font-medium">Belum ada pendaftaran penumpang atau mitra driver yang menunggu ACC.</div>
                        @endforelse
                    </div>
                </div>
            </div>

            <!-- ADMIN SECTION 2: TARIFF MANAGEMENT -->
            <div id="adm-sec-tariffs" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <h3 class="text-base font-extrabold text-[#0F172A] mb-1">Manajemen Tarif Dasar Wilayah</h3>
                <p class="text-xs text-slate-500 mb-4">Sesuaikan tarif per kilometer untuk 3 layanan inti</p>
                <form method="POST" action="{{ route('admin.tariffs.update') }}">
                    @csrf
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        @foreach($services as $svc)
                            @php
                                $cardBg = $svc->service_key === 'paket_makanan' ? 'border-amber-200 bg-amber-50/60' : 'border-blue-100 bg-[#EBF3FF]/50';
                                $labelColor = $svc->service_key === 'paket_makanan' ? 'text-amber-700' : ($svc->service_key === 'mobil' ? 'text-[#081B3A]' : 'text-[#0057D9]');
                            @endphp
                            <div class="p-4 rounded-2xl border {{ $cardBg }} space-y-2.5">
                                <span class="text-xs font-extrabold {{ $labelColor }}">{{ $svc->name }}</span>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-500 mb-1">Tarif / km (Rp)</label>
                                    <input type="number" name="rate_{{ $svc->service_key }}" value="{{ $svc->rate_per_km }}" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-extrabold">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-500 mb-1">Tarif Minimum (Rp)</label>
                                    <input type="number" name="min_{{ $svc->service_key }}" value="{{ $svc->min_fare }}" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                                </div>
                            </div>
                        @endforeach
                    </div>
                    <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition shadow-md">
                        Simpan Perubahan Tarif
                    </button>
                </form>

                <!-- Global Order Offer Timeout Setting -->
                <div class="mt-6 pt-6 border-t border-slate-100">
                    <h4 class="text-sm font-extrabold text-[#0F172A] mb-1">Pengaturan Global Waktu Order ke Driver</h4>
                    <p class="text-xs text-slate-500 mb-3">Batas waktu driver menerima pesanan sebelum otomatis dialihkan ke driver terdekat berikutnya (saat ini: <b>{{ $orderOfferTimeoutMinutes }} menit</b>)</p>
                    <form method="POST" action="{{ route('admin.settings.timeout') }}" class="flex flex-wrap items-center gap-3">
                        @csrf
                        <div class="flex items-center gap-2">
                            <input type="number" name="minutes" min="1" max="60" value="{{ $orderOfferTimeoutMinutes }}" required class="w-24 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-center">
                            <span class="text-xs font-bold text-slate-600">Menit</span>
                        </div>
                        <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#FFC700] hover:bg-amber-400 text-[#0F172A] text-xs font-extrabold transition">
                            Simpan Waktu Global
                        </button>
                    </form>
                </div>

                <!-- Biaya Aplikasi Penumpang (Aktif / Nonaktif) -->
                <div class="mt-6 pt-6 border-t border-slate-100">
                    <h4 class="text-sm font-extrabold text-[#0F172A] mb-1">Biaya Aplikasi Penumpang</h4>
                    <p class="text-xs text-slate-500 mb-3">Tambahkan biaya layanan aplikasi yang dibebankan ke penumpang pada setiap pesanan (dapat diaktifkan atau dinonaktifkan kapan saja).</p>
                    <form method="POST" action="{{ route('admin.settings.appfee') }}" class="flex flex-wrap items-center gap-3">
                        @csrf
                        <label class="inline-flex items-center gap-2 text-xs font-extrabold text-[#0F172A] bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer">
                            <input type="checkbox" name="enabled" value="1" {{ $appFeeEnabled ? 'checked' : '' }} class="rounded text-[#0057D9]">
                            <span>Aktifkan Biaya Aplikasi</span>
                        </label>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-500">Rp</span>
                            <input type="number" name="amount" min="0" max="50000" value="{{ $appFeeAmount }}" required class="w-28 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold">
                        </div>
                        <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition">
                            Simpan Biaya Aplikasi
                        </button>
                    </form>
                </div>

                <!-- #3 & #14: Auto-Cancel Tanpa Chat Awal Driver & Maksimal Ukuran Foto Driver -->
                <div class="mt-6 pt-6 border-t border-slate-100">
                    <h4 class="text-sm font-extrabold text-[#0F172A] mb-1">Aturan Operasional Global (Auto-Cancel Chat & Ukuran Foto Driver)</h4>
                    <p class="text-xs text-slate-500 mb-3">Atur batas waktu auto-cancel jika driver belum mengirim chat awal setelah terima order (0 = nonaktif), serta batas maksimal ukuran foto pendaftaran driver.</p>
                    <form method="POST" action="{{ route('admin.settings.rules') }}" class="flex flex-wrap items-end gap-4">
                        @csrf
                        <div>
                            <label class="block text-[11px] font-bold text-slate-600 mb-1">Auto-Cancel Tanpa Chat Awal (Menit)</label>
                            <input type="number" name="driver_no_chat_cancel_minutes" min="0" max="60" value="{{ $driverNoChatCancelMinutes }}" required class="w-32 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-600 mb-1">Maksimal Foto Driver (KB, 1024 = 1MB)</label>
                            <input type="number" name="max_driver_photo_kb" min="100" max="10240" value="{{ $maxDriverPhotoKb }}" required class="w-40 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold">
                        </div>
                        <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#081B3A] text-[#FFC700] text-xs font-extrabold transition">
                            Simpan Aturan Global
                        </button>
                    </form>
                </div>
            </div>

            <!-- ADMIN SECTION 3: TICKETS & 3-WAY DISPUTE CHAT ROOM (PENUMPANG + DRIVER + ADMIN) -->
            <div id="adm-sec-tickets" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <h3 class="text-base font-extrabold text-[#0F172A] mb-3">Tiket Bantuan, Detail Keluhan & Room Chat 3-Arah</h3>
                <div class="space-y-4 text-xs">
                    @forelse($tickets as $tkt)
                        @php $tMsgs = $ticketChats->get($tkt->id) ?? collect(); @endphp
                        <div class="p-4 rounded-2xl border border-slate-200 space-y-3">
                            <div class="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <span class="font-extrabold {{ $tkt->status === 'resolved' ? 'text-[#0057D9]' : 'text-red-600' }}">#{{ $tkt->ticket_code }} • {{ $tkt->service_label }}</span>
                                    <p class="font-bold text-[#0F172A] mt-0.5 text-sm">{{ $tkt->subject }}</p>
                                    <p class="text-slate-500 mt-0.5">
                                        Pelapor: <b>{{ $tkt->reporter_name }}</b> • ID Penumpang: <b>#{{ $tkt->customer_id ?? '-' }}</b> • ID Driver: <b>#{{ $tkt->driver_id ?? '-' }}</b>
                                    </p>
                                    @if($tkt->customer_confirmed_resolved)
                                        <span class="inline-block mt-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-extrabold text-[10px]">✓ Dikonfirmasi Selesai oleh Penumpang</span>
                                    @endif
                                </div>
                                @if($tkt->status === 'open')
                                    <form method="POST" action="{{ route('admin.tickets.resolve', $tkt->id) }}">
                                        @csrf
                                        <button type="submit" class="px-3.5 py-2 rounded-xl bg-[#0057D9] text-white font-extrabold">Tandai Selesai</button>
                                    </form>
                                @else
                                    <span class="px-3 py-1.5 rounded-xl bg-[#EBF3FF] text-[#0057D9] font-extrabold">Selesai</span>
                                @endif
                            </div>

                            <!-- 3-Way Dispute Chat Room -->
                            <div class="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
                                <p class="text-[10px] font-extrabold text-[#0057D9] uppercase">Room Chat Penyelesaian (Penumpang • Driver • Admin)</p>
                                <div class="max-h-44 overflow-y-auto space-y-1.5">
                                    @forelse($tMsgs as $tm)
                                        <div class="p-2 rounded-xl {{ $tm->sender_role === 'admin' ? 'bg-[#0057D9] text-white ml-8' : 'bg-white border border-slate-200 mr-8' }}">
                                            <p class="text-[10px] font-extrabold {{ $tm->sender_role === 'admin' ? 'text-blue-200' : 'text-[#0057D9]' }}">{{ $tm->sender_name }}</p>
                                            <p class="text-xs">{{ $tm->message }}</p>
                                        </div>
                                    @empty
                                        <p class="text-[11px] text-slate-400 italic">Belum ada percakapan di tiket ini. Kirim pesan ke penumpang & driver di bawah.</p>
                                    @endforelse
                                </div>
                                <form method="POST" action="{{ route('admin.tickets.chat', $tkt->id) }}" class="flex gap-2 pt-1">
                                    @csrf
                                    <input type="text" name="message" required placeholder="Kirim pesan ke Penumpang & Driver..." class="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs">
                                    <button type="submit" class="px-3.5 py-1.5 rounded-xl bg-[#081B3A] text-[#FFC700] font-extrabold text-xs">Kirim</button>
                                </form>
                            </div>
                        </div>
                    @empty
                        <p class="py-6 text-center text-slate-400">Belum ada tiket komplain.</p>
                    @endforelse
                </div>
            </div>

            <!-- ADMIN SECTION 4: KONFIRMASI TOP UP PENUMPANG + QR CODE STATIS -->
            <div id="adm-sec-topups" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100 space-y-5">
                <!-- Static QR Code Pembayaran Settings -->
                <div class="p-4 rounded-2xl bg-[#EBF3FF]/70 border border-blue-100">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div class="flex-1">
                            <h3 class="text-sm font-extrabold text-[#081B3A]">QR Code Pembayaran Statis (Top Up)</h3>
                            <p class="text-xs text-slate-500 mt-0.5">Upload gambar QRIS / QR Code pembayaran resmi Quick Jek. Gambar ini otomatis tampil di aplikasi Penumpang saat melakukan Top Up.</p>
                            <form method="POST" action="{{ route('admin.topup.qr.update') }}" enctype="multipart/form-data" class="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                @csrf
                                <input type="text" name="qr_label" value="{{ $topupQrLabel }}" placeholder="Nama Merchant / Rekening" class="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                                <input type="file" name="qr_file" accept="image/*" class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs">
                                <button type="submit" class="py-2 px-4 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition">Simpan QR Code</button>
                            </form>
                        </div>
                        @if($topupQrImage)
                            <div class="shrink-0 text-center">
                                <img src="{{ $topupQrImage }}" alt="QR Statis" class="w-28 h-28 object-contain bg-white rounded-2xl border border-slate-200 p-1.5 shadow-sm mx-auto">
                                <span class="text-[10px] font-extrabold text-[#0057D9] block mt-1">QR Aktif</span>
                            </div>
                        @endif
                    </div>
                </div>

                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-base font-extrabold text-[#0F172A]">Konfirmasi Top Up QuickPay Penumpang</h3>
                        <p class="text-xs text-slate-500">Periksa foto bukti transfer penumpang sebelum menyetujui penambahan saldo</p>
                    </div>
                    <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-[#FFC700] text-[#0F172A]">{{ $pendingTopupsCount }} Menunggu</span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    @forelse($topups as $tp)
                        <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3">
                            <div class="flex items-start justify-between gap-3">
                                <div>
                                    <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full {{ $tp->status === 'approved' ? 'bg-green-100 text-green-700' : ($tp->status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-[#FFC700] text-[#0F172A]') }}">
                                        {{ $tp->status === 'approved' ? 'Disetujui' : ($tp->status === 'rejected' ? 'Ditolak' : 'Menunggu Konfirmasi') }}
                                    </span>
                                    <h4 class="text-sm font-extrabold text-[#0F172A] mt-1.5">{{ $tp->user_name }}</h4>
                                    <p class="text-lg font-extrabold text-[#0057D9]">Rp {{ number_format($tp->amount, 0, ',', '.') }}</p>
                                    @if($tp->note)
                                        <p class="text-xs text-slate-600 mt-0.5">Catatan: {{ $tp->note }}</p>
                                    @endif
                                    <p class="text-[11px] text-slate-400 mt-1">{{ $tp->created_at?->format('d M Y H:i') }}</p>
                                </div>
                                @if($tp->proof_image)
                                    <button type="button" onclick="openProofModal(this.dataset.src)" data-src="{{ $tp->proof_image }}" class="shrink-0 group relative">
                                        <img src="{{ $tp->proof_image }}" alt="Bukti Transfer" class="w-24 h-24 object-cover rounded-xl border border-slate-200 shadow-sm group-hover:opacity-80 transition">
                                        <span class="block text-[10px] font-bold text-[#0057D9] mt-1 text-center">Perbesar</span>
                                    </button>
                                @endif
                            </div>

                            @if($tp->status === 'pending')
                                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70">
                                    <form method="POST" action="{{ route('admin.topups.reject', $tp->id) }}">
                                        @csrf
                                        <button type="submit" class="w-full py-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 text-xs font-bold transition">Tolak</button>
                                    </form>
                                    <form method="POST" action="{{ route('admin.topups.approve', $tp->id) }}">
                                        @csrf
                                        <button type="submit" class="w-full py-2 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition">Konfirmasi (ACC)</button>
                                    </form>
                                </div>
                            @elseif($tp->admin_note)
                                <p class="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200/70">{{ $tp->admin_note }}</p>
                            @endif
                        </div>
                    @empty
                        <div class="col-span-2 py-8 text-center text-xs text-slate-400">Belum ada permintaan Top Up dari penumpang.</div>
                    @endforelse
                </div>
            </div>

            <!-- ADMIN SECTION 5: ROOM CHAT BANTUAN -->
            <div id="adm-sec-support" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <div class="mb-4">
                    <h3 class="text-base font-extrabold text-[#0F172A]">Room Chat Pusat Bantuan Quick Jek</h3>
                    <p class="text-xs text-slate-500">Balas pesan bantuan langsung dari Penumpang & Mitra Driver secara real-time</p>
                </div>

                <div class="space-y-4">
                    @forelse($supportThreads as $thread)
                        <div class="rounded-2xl border border-slate-200 overflow-hidden">
                            <div class="bg-[#081B3A] text-white px-4 py-3 flex items-center justify-between">
                                <div>
                                    <span class="text-xs font-extrabold">{{ $thread['user_name'] }}</span>
                                    <span class="ml-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full {{ $thread['user_role'] === 'driver' ? 'bg-[#FFC700] text-[#0F172A]' : 'bg-[#0057D9] text-white' }}">
                                        {{ $thread['user_role'] === 'driver' ? 'Mitra Driver' : 'Penumpang' }}
                                    </span>
                                </div>
                                <span class="text-[11px] text-blue-200">{{ $thread['user_phone'] }}</span>
                            </div>

                            <div class="p-4 bg-slate-50 max-h-64 overflow-y-auto space-y-2">
                                @foreach($thread['messages'] as $msg)
                                    @php $isAdmin = in_array($msg->sender_role, ['admin', 'superadmin']); @endphp
                                    <div class="flex {{ $isAdmin ? 'justify-end' : 'justify-start' }}">
                                        <div class="max-w-[80%] rounded-2xl px-3.5 py-2 text-xs {{ $isAdmin ? 'bg-[#0057D9] text-white' : 'bg-white border border-slate-200 text-[#0F172A]' }}">
                                            <p class="font-extrabold text-[10px] {{ $isAdmin ? 'text-blue-200' : 'text-[#0057D9]' }} mb-0.5">{{ $msg->sender_name }}</p>
                                            <p class="leading-relaxed">{{ $msg->message }}</p>
                                            <p class="text-[9px] mt-1 opacity-70 text-right">{{ $msg->created_at?->format('H:i') }}</p>
                                        </div>
                                    </div>
                                @endforeach
                            </div>

                            <form method="POST" action="{{ route('admin.support.reply', $thread['user_id']) }}" class="p-3 bg-white border-t border-slate-200 flex gap-2">
                                @csrf
                                <input type="text" name="message" required placeholder="Ketik balasan untuk {{ $thread['user_name'] }}..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0057D9]">
                                <button type="submit" class="px-4 py-2 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition">Kirim</button>
                            </form>
                        </div>
                    @empty
                        <div class="py-10 text-center text-xs text-slate-400">Belum ada pesan masuk di Pusat Bantuan.</div>
                    @endforelse
                </div>
            </div>

            <!-- ADMIN SECTION 6: TITIK POIN PETA (LATITUDE & LONGITUDE) -->
            <div id="adm-sec-mappoints" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100 space-y-5">
                <div>
                    <h3 class="text-base font-extrabold text-[#0F172A]">Tambah Titik Poin Peta (Latitude & Longitude)</h3>
                    <p class="text-xs text-slate-500">Titik poin yang ditambahkan akan muncul di peta Admin dan sebagai referensi lokasi di aplikasi Penumpang</p>
                </div>

                <form method="POST" action="{{ route('admin.mappoints.store') }}" class="p-4 rounded-2xl bg-[#EBF3FF]/60 border border-blue-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    @csrf
                    <div>
                        <label class="block text-[11px] font-extrabold text-slate-600 mb-1">Nama Titik Poin</label>
                        <input type="text" name="name" required placeholder="Contoh: Terminal Bunder Gresik" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                    </div>
                    <div>
                        <label class="block text-[11px] font-extrabold text-slate-600 mb-1">Kategori</label>
                        <select name="category" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                            <option value="Umum">Umum</option>
                            <option value="Kampus">Kampus / Sekolah</option>
                            <option value="Terminal">Terminal / Stasiun</option>
                            <option value="Resto">Resto / Kuliner</option>
                            <option value="Mall">Mall / Pusat Belanja</option>
                            <option value="Rumah Sakit">Rumah Sakit</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-[11px] font-extrabold text-slate-600 mb-1">Keterangan (Opsional)</label>
                        <input type="text" name="description" placeholder="Patokan / detail area" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium">
                    </div>
                    <div class="md:col-span-2">
                        <label class="block text-[11px] font-extrabold text-slate-600 mb-1">Koordinat (Latitude, Longitude)</label>
                        <input type="text" name="coordinates" required placeholder="-6.982413810214561, 112.52537536282325" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold">
                        <p class="text-[10px] text-slate-400 mt-0.5">Salin langsung dari Google Maps, contoh: -6.982413810214561, 112.52537536282325</p>
                    </div>
                    <div class="flex items-center">
                        <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold transition shadow-sm">
                            + Simpan Titik Poin
                        </button>
                    </div>
                </form>

                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase">
                                <th class="py-2.5 px-3">Nama Titik Poin</th>
                                <th class="py-2.5 px-3">Kategori</th>
                                <th class="py-2.5 px-3">Koordinat (Lat, Lng)</th>
                                <th class="py-2.5 px-3">Keterangan</th>
                                <th class="py-2.5 px-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-xs">
                            @forelse($mapPoints as $pt)
                                <tr class="hover:bg-slate-50/80">
                                    <td class="py-2.5 px-3 font-extrabold text-[#0F172A]">{{ $pt->name }}</td>
                                    <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-lg bg-[#EBF3FF] text-[#0057D9] font-bold text-[11px]">{{ $pt->category }}</span></td>
                                    <td class="py-2.5 px-3 font-mono text-slate-600">{{ $pt->latitude }}, {{ $pt->longitude }}</td>
                                    <td class="py-2.5 px-3 text-slate-500">{{ $pt->description ?? '-' }}</td>
                                    <td class="py-2.5 px-3 text-right">
                                        <form method="POST" action="{{ route('admin.mappoints.delete', $pt->id) }}" onsubmit="return confirm('Hapus titik poin ini?')">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-bold text-[11px]">Hapus</button>
                                        </form>
                                    </td>
                                </tr>
                            @empty
                                <tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada titik poin yang ditambahkan.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- ADMIN SECTION 7: KELOLA AKUN PENUMPANG & DRIVER + RESET PASSWORD + EDIT FOTO KTP/STNK -->
            <div id="adm-sec-users" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100 space-y-4">
                <div>
                    <h3 class="text-base font-extrabold text-[#0F172A]">Kelola Detail Akun Penumpang & Driver</h3>
                    <p class="text-xs text-slate-500">Aktifkan/nonaktifkan akun, generate ulang password lupa sandi, serta ubah foto KTP & STNK mitra driver</p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    @forelse($managedUsers as $u)
                        <div class="p-4 rounded-2xl border {{ $u->password_reset_requested ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200 bg-slate-50/50' }} space-y-3">
                            <div class="flex items-start justify-between gap-2">
                                <div>
                                    <div class="flex flex-wrap items-center gap-1.5 mb-1">
                                        <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full {{ $u->role === 'driver' ? 'bg-[#FFC700] text-[#0F172A]' : 'bg-[#0057D9] text-white' }}">
                                            {{ $u->role === 'driver' ? 'Driver' : 'Penumpang' }}
                                        </span>
                                        <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full {{ $u->is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700' }}">
                                            {{ $u->is_active ? 'Aktif' : 'Nonaktif' }}
                                        </span>
                                        @if($u->password_reset_requested)
                                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500 text-white">Lupa Password!</span>
                                        @endif
                                    </div>
                                    <h4 class="text-sm font-extrabold text-[#0F172A]">{{ $u->name }} <span class="text-amber-500">★ {{ number_format($u->rating ?? 5, 1) }}</span></h4>
                                    <p class="text-xs text-slate-600">{{ $u->email }} • {{ $u->phone }}</p>
                                    <p class="text-xs font-bold text-[#0057D9] mt-0.5">Saldo: Rp {{ number_format($u->wallet_balance ?? 0, 0, ',', '.') }}</p>
                                    @if($u->role === 'driver')
                                        <p class="text-[11px] text-slate-500">{{ $u->vehicle_type }} • Plat: {{ $u->plate_number ?: '-' }} • NIK: {{ $u->nik ?: '-' }}</p>
                                    @endif
                                </div>
                            </div>

                            <div class="flex flex-wrap gap-2">
                                <form method="POST" action="{{ route('admin.users.toggle', $u->id) }}">
                                    @csrf
                                    <button type="submit" class="px-3 py-1.5 rounded-xl text-xs font-extrabold {{ $u->is_active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-600 text-white hover:bg-green-700' }}">
                                        {{ $u->is_active ? 'Nonaktifkan' : 'Aktifkan' }}
                                    </button>
                                </form>
                                <form method="POST" action="{{ route('admin.users.resetpwd', $u->id) }}" onsubmit="return confirm('Generate password baru untuk {{ $u->name }}?')">
                                    @csrf
                                    <button type="submit" class="px-3 py-1.5 rounded-xl bg-[#081B3A] text-[#FFC700] text-xs font-extrabold">
                                        Generate Password Baru
                                    </button>
                                </form>
                            </div>

                            @if($u->role === 'driver')
                                <div class="pt-2 border-t border-slate-200/70 space-y-2">
                                    <div class="flex flex-wrap gap-2">
                                        @foreach(['driver_photo' => 'Driver', 'ktp_photo' => 'KTP', 'stnk_photo' => 'STNK', 'sim_photo' => 'SIM'] as $fld => $lbl)
                                            @if($u->$fld)
                                                <button type="button" onclick="openProofModal(this.dataset.src)" data-src="{{ $u->$fld }}" class="text-center">
                                                    <img src="{{ $u->$fld }}" alt="{{ $lbl }}" class="w-16 h-12 object-cover rounded-lg border border-slate-200">
                                                    <span class="block text-[9px] font-bold text-[#0057D9]">{{ $lbl }}</span>
                                                </button>
                                            @endif
                                        @endforeach
                                    </div>
                                    <form method="POST" action="{{ route('admin.users.photos', $u->id) }}" enctype="multipart/form-data" class="grid grid-cols-2 gap-1.5 items-end">
                                        @csrf
                                        <div>
                                            <label class="block text-[10px] font-bold text-slate-500">Ubah Foto Driver</label>
                                            <input type="file" name="driver_photo" accept="image/*" class="w-full text-[10px]">
                                        </div>
                                        <div>
                                            <label class="block text-[10px] font-bold text-slate-500">Ubah Foto KTP</label>
                                            <input type="file" name="ktp_photo" accept="image/*" class="w-full text-[10px]">
                                        </div>
                                        <div>
                                            <label class="block text-[10px] font-bold text-slate-500">Ubah Foto STNK</label>
                                            <input type="file" name="stnk_photo" accept="image/*" class="w-full text-[10px]">
                                        </div>
                                        <div>
                                            <label class="block text-[10px] font-bold text-slate-500">Ubah Foto SIM</label>
                                            <input type="file" name="sim_photo" accept="image/*" class="w-full text-[10px]">
                                        </div>
                                        <button type="submit" class="col-span-2 py-1.5 px-2.5 rounded-lg bg-[#0057D9] text-white text-[10px] font-extrabold">Simpan Perubahan Foto Driver</button>
                                    </form>
                                </div>
                            @endif
                        </div>
                    @empty
                        <div class="col-span-2 py-8 text-center text-xs text-slate-400">Belum ada akun penumpang atau driver.</div>
                    @endforelse
                </div>
            </div>

            <!-- ADMIN SECTION 8: RIWAYAT SALDO MASUK & KELUAR DENGAN FILTER (DEFAULT HARI INI) -->
            <div id="adm-sec-walletlogs" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100 space-y-4">
                <div>
                    <h3 class="text-base font-extrabold text-[#0F172A]">Riwayat Saldo Masuk & Keluar (Penumpang & Driver)</h3>
                    <p class="text-xs text-slate-500">Filter berdasarkan jenis mutasi, pengguna, dan rentang tanggal (default: hari ini {{ $wfStart }})</p>
                </div>

                <form method="GET" action="{{ route('admin.dashboard') }}" class="p-3.5 rounded-2xl bg-[#EBF3FF]/60 border border-blue-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                    <input type="hidden" name="tab" value="walletlogs">
                    <div>
                        <label class="block text-[10px] font-extrabold text-slate-600 mb-1">Jenis Mutasi</label>
                        <select name="wf_type" class="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                            <option value="all" {{ $wfType === 'all' ? 'selected' : '' }}>Semua</option>
                            <option value="credit" {{ $wfType === 'credit' ? 'selected' : '' }}>Saldo Masuk (+)</option>
                            <option value="debit" {{ $wfType === 'debit' ? 'selected' : '' }}>Saldo Keluar (-)</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-extrabold text-slate-600 mb-1">Pengguna</label>
                        <select name="wf_user" class="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                            <option value="">Semua Pengguna</option>
                            @foreach($managedUsers as $mu)
                                <option value="{{ $mu->id }}" {{ (string)$wfUser === (string)$mu->id ? 'selected' : '' }}>{{ $mu->name }} ({{ $mu->role }})</option>
                            @endforeach
                        </select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-extrabold text-slate-600 mb-1">Dari Tanggal</label>
                        <input type="date" name="wf_start" value="{{ $wfStart }}" class="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                    </div>
                    <div>
                        <label class="block text-[10px] font-extrabold text-slate-600 mb-1">Sampai Tanggal</label>
                        <input type="date" name="wf_end" value="{{ $wfEnd }}" class="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                    </div>
                    <button type="submit" class="py-2 px-4 rounded-xl bg-[#0057D9] text-white text-xs font-extrabold">Terapkan Filter</button>
                </form>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase">
                                <th class="py-2.5 px-3">Waktu</th>
                                <th class="py-2.5 px-3">Pengguna</th>
                                <th class="py-2.5 px-3">Keterangan</th>
                                <th class="py-2.5 px-3 text-right">Mutasi</th>
                                <th class="py-2.5 px-3 text-right">Saldo Akhir</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-xs">
                            @forelse($walletTransactions as $tx)
                                <tr class="hover:bg-slate-50/80">
                                    <td class="py-2.5 px-3 text-slate-500">{{ $tx->created_at?->format('d M H:i') }}</td>
                                    <td class="py-2.5 px-3">
                                        <p class="font-extrabold text-[#0F172A]">{{ $tx->user_name }}</p>
                                        <span class="text-[10px] font-bold uppercase text-slate-400">{{ $tx->user_role }}</span>
                                    </td>
                                    <td class="py-2.5 px-3 text-slate-700 font-medium">{{ $tx->description }}</td>
                                    <td class="py-2.5 px-3 text-right font-extrabold {{ $tx->type === 'credit' ? 'text-green-600' : 'text-red-600' }}">
                                        {{ $tx->type === 'credit' ? '+' : '-' }}Rp {{ number_format($tx->amount, 0, ',', '.') }}
                                    </td>
                                    <td class="py-2.5 px-3 text-right font-bold text-[#0F172A]">Rp {{ number_format($tx->balance_after, 0, ',', '.') }}</td>
                                </tr>
                            @empty
                                <tr><td colspan="5" class="py-8 text-center text-slate-400">Belum ada mutasi saldo.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Proof Image Lightbox Modal -->
<div id="proof-modal" class="hidden fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onclick="this.classList.add('hidden')">
    <div class="bg-white rounded-3xl p-3 max-w-lg w-full shadow-2xl" onclick="event.stopPropagation()">
        <div class="flex items-center justify-between px-2 pb-2">
            <span class="text-xs font-extrabold text-[#0F172A]">Bukti Transfer Top Up</span>
            <button type="button" onclick="document.getElementById('proof-modal').classList.add('hidden')" class="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold">Tutup</button>
        </div>
        <img id="proof-modal-img" src="" alt="Bukti Transfer" class="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-50">
    </div>
</div>
@endsection

@push('scripts')
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
<script>
    function switchAdminSection(sec) {
        document.querySelectorAll('.adm-section').forEach(el => el.classList.add('hidden'));
        document.getElementById(`adm-sec-${sec}`).classList.remove('hidden');
        document.querySelectorAll('.adm-nav').forEach(btn => {
            btn.className = 'adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap transition';
        });
        document.getElementById(`adm-nav-${sec}`).className = 'adm-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold bg-[#0057D9] text-white whitespace-nowrap transition';
    }

    function filterAdminOrders(filterType) {
        document.querySelectorAll('.adm-filter').forEach(btn => {
            btn.className = 'adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600';
        });
        document.getElementById(`adm-filter-${filterType}`).className = 'adm-filter px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#081B3A] text-[#FFC700]';
        document.querySelectorAll('.order-row').forEach(row => {
            row.classList.toggle('hidden', !(filterType === 'all' || row.dataset.service === filterType));
        });
    }

    function openProofModal(src) {
        document.getElementById('proof-modal-img').src = src;
        document.getElementById('proof-modal').classList.remove('hidden');
    }

    document.addEventListener('DOMContentLoaded', () => {
        const urlTab = new URLSearchParams(window.location.search).get('tab');
        const activeTab = urlTab || @json(session('active_tab'));
        if (activeTab && document.getElementById(`adm-sec-${activeTab}`)) {
            switchAdminSection(activeTab);
        }

        // #9: Render Financial Bar Chart
        const chartEl = document.getElementById('admin-finance-chart');
        if (chartEl && typeof Chart !== 'undefined') {
            new Chart(chartEl, {
                type: 'bar',
                data: {
                    labels: ['Uang Masuk', 'Uang Keluar', 'Komisi Didapatkan', 'Total Hasil Orderan'],
                    datasets: [{
                        label: 'Rupiah (Rp)',
                        data: [
                            {{ (int) $totalMoneyIn }},
                            {{ (int) $totalMoneyOut }},
                            {{ (int) $totalCommission }},
                            {{ (int) $totalOrderRevenue }}
                        ],
                        backgroundColor: ['#16A34A', '#DC2626', '#FFC700', '#0057D9'],
                        borderRadius: 12,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } }
                }
            });
        }

        const map = L.map('admin-live-map').setView([-7.1568, 112.6555], 11);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);

        const pickupSignSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="42" height="58" viewBox="0 0 64 90">
            <rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <circle cx="32" cy="30" r="28" fill="#FF6B1A" stroke="#FFFFFF" stroke-width="2.5"/>
            <text x="32" y="27" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="13">Pick up</text>
            <text x="32" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="13">point</text>
        </svg>`;
        const pickupIcon = L.divIcon({ className: '', html: pickupSignSvg, iconSize: [42, 58], iconAnchor: [21, 56] });
        const dropoffSignSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="42" height="58" viewBox="0 0 64 90">
            <rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <circle cx="32" cy="30" r="28" fill="#16A34A" stroke="#FFFFFF" stroke-width="2.5"/>
            <text x="32" y="34" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="13">Tujuan</text>
        </svg>`;
        const dropoffIcon = L.divIcon({ className: '', html: dropoffSignSvg, iconSize: [42, 58], iconAnchor: [21, 56] });

        const orders = @json($orders->take(20)->values());
        const drivers = @json($onlineDrivers->values());
        const mapPoints = @json($mapPoints->values());
        const bounds = [];

        orders.forEach(ord => {
            const p = [Number(ord.pickup_lat), Number(ord.pickup_lng)];
            const d = [Number(ord.dropoff_lat), Number(ord.dropoff_lng)];
            bounds.push(p, d);
            L.marker(p, { icon: pickupIcon })
                .bindPopup(`<b>Jemput #${ord.order_code}</b> (${ord.service_type})<br/>Pelanggan: ${ord.customer_name}<br/>${ord.pickup_address}`)
                .addTo(map);
            L.marker(d, { icon: dropoffIcon })
                .bindPopup(`<b>Tujuan #${ord.order_code}</b><br/>${ord.dropoff_address}`)
                .addTo(map);
            L.polyline([p, d], { color: '#0057D9', weight: 3, dashArray: '6, 6' }).addTo(map);
        });

        drivers.forEach(drv => {
            if (drv.current_lat && drv.current_lng) {
                const pos = [Number(drv.current_lat), Number(drv.current_lng)];
                bounds.push(pos);
                L.circleMarker(pos, { radius: 7, fillColor: '#FFC700', color: '#081B3A', weight: 2, fillOpacity: 1 })
                    .bindPopup(`<b>Driver Online: ${drv.name}</b><br/>${drv.vehicle_type || ''} • ${drv.plate_number || ''}`)
                    .addTo(map);
            }
        });

        mapPoints.forEach(pt => {
            const pos = [Number(pt.latitude), Number(pt.longitude)];
            bounds.push(pos);
            L.circleMarker(pos, { radius: 8, fillColor: '#0057D9', color: '#FFC700', weight: 3, fillOpacity: 1 })
                .bindPopup(`<b>📍 ${pt.name}</b> (${pt.category || 'Umum'})<br/>${pt.description || ''}<br/><small>${pt.latitude}, ${pt.longitude}</small>`)
                .addTo(map);
        });

        if (bounds.length > 0) map.fitBounds(bounds, { padding: [30, 30] });
    });
</script>
@endpush
