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

            <!-- ADMIN SECTION 1: LIVE LEAFLET MAP, MONITORING ORDERS & DRIVER VERIFICATION -->
            <div id="adm-sec-overview" class="adm-section space-y-6">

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
                                        <td class="py-3 px-3 text-slate-600 font-medium">{{ $ord->pickup_address }} → {{ $ord->dropoff_address }}</td>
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
                                    <p class="text-xs font-semibold text-slate-600 mt-0.5">{{ $drv->role === 'driver' ? ($drv->vehicle_type . ' • ' . $drv->plate_number) : 'Akun Penumpang Quick Jek' }}</p>
                                    <p class="text-[11px] text-slate-400 mt-1">{{ $drv->phone }} • {{ $drv->email }}</p>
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
            </div>

            <!-- ADMIN SECTION 3: TICKETS -->
            <div id="adm-sec-tickets" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <h3 class="text-base font-extrabold text-[#0F172A] mb-3">Tiket Bantuan & Komplain Pelanggan</h3>
                <div class="space-y-2.5 text-xs">
                    @forelse($tickets as $tkt)
                        <div class="p-3.5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <span class="font-extrabold {{ $tkt->status === 'resolved' ? 'text-[#0057D9]' : 'text-red-600' }}">#{{ $tkt->ticket_code }} • {{ $tkt->service_label }}</span>
                                <p class="font-bold text-[#0F172A] mt-0.5">{{ $tkt->subject }}</p>
                                <p class="text-slate-500">Pelapor: {{ $tkt->reporter_name }}</p>
                            </div>
                            @if($tkt->status === 'open')
                                <form method="POST" action="{{ route('admin.tickets.resolve', $tkt->id) }}">
                                    @csrf
                                    <button type="submit" class="px-3.5 py-2 rounded-xl bg-[#0057D9] text-white font-extrabold">Selesaikan</button>
                                </form>
                            @else
                                <span class="px-3 py-1.5 rounded-xl bg-[#EBF3FF] text-[#0057D9] font-extrabold">Selesai</span>
                            @endif
                        </div>
                    @empty
                        <p class="py-6 text-center text-slate-400">Belum ada tiket komplain.</p>
                    @endforelse
                </div>
            </div>
        </div>
    </div>
</section>
@endsection

@push('scripts')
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

    document.addEventListener('DOMContentLoaded', () => {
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

        if (bounds.length > 0) map.fitBounds(bounds, { padding: [30, 30] });
    });
</script>
@endpush
