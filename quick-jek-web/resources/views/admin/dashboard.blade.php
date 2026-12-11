@extends('layouts.app')

@section('title', 'Admin Operasional — Quick Jek')

@section('content')
<section class="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 animate-fade-in">
    <div class="flex flex-col lg:flex-row gap-6">

        <!-- Admin Sidebar -->
        <aside class="w-full lg:w-64 shrink-0">
            <div class="bg-white rounded-3xl p-4 shadow-soft border border-slate-200/70">
                <div class="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
                    <div class="w-10 h-10 rounded-2xl bg-[#0057D9] text-[#FFC700] flex items-center justify-center shadow-xs">
                        <i data-lucide="shield-check" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-[10px] font-extrabold uppercase tracking-wider text-[#0057D9]">Admin Operasional</p>
                        <h2 class="text-sm font-extrabold text-[#0F172A]">Wilayah {{ auth()->user()->region ?? 'Jabodetabek' }}</h2>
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
            <!-- KPI Cards -->
            <div class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Order Aktif Live</span>
                        <div class="w-8 h-8 rounded-xl bg-[#EBF3FF] text-[#0057D9] flex items-center justify-center"><i data-lucide="activity" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ $activeOrdersCount }}</p>
                    <span class="text-[11px] font-bold text-[#0057D9]">+12% dari jam lalu</span>
                </div>

                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Driver Online</span>
                        <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><i data-lucide="users" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">1.240</p>
                    <span class="text-[11px] font-semibold text-slate-500">890 Motor • 350 Mobil</span>
                </div>

                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Pesanan Selesai</span>
                        <div class="w-8 h-8 rounded-xl bg-[#EBF3FF] text-[#0057D9] flex items-center justify-center"><i data-lucide="check-circle" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ number_format($completedOrdersCount, 0, ',', '.') }}</p>
                    <span class="text-[11px] font-bold text-[#0057D9]">98.4% Tingkat Sukses</span>
                </div>

                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-slate-500">Tiket Komplain</span>
                        <div class="w-8 h-8 rounded-xl bg-[#FFC700]/25 text-[#0F172A] flex items-center justify-center"><i data-lucide="alert-circle" class="w-4 h-4"></i></div>
                    </div>
                    <p class="text-2xl font-extrabold text-[#0F172A]">{{ $openTicketsCount }}</p>
                    <span class="text-[11px] font-bold text-amber-600">Perlu tindak lanjut</span>
                </div>
            </div>

            <!-- ADMIN SECTION 1: LIVE GOOGLE MAP, MONITORING ORDERS & DRIVER VERIFICATION -->
            <div id="adm-sec-overview" class="adm-section space-y-6">

                <!-- Live Google Maps Fleet & Order Radar -->
                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                                <i data-lucide="map-pin" class="w-4 h-4 text-[#0057D9]"></i>
                                Peta Pantauan Live Order & Driver (Google Maps)
                            </h3>
                            <p class="text-xs text-slate-500">Lokasi real-time titik penjemputan, pengantaran, dan mitra driver aktif</p>
                        </div>
                        <span class="inline-flex items-center gap-1.5 text-[11px] font-extrabold bg-[#EBF3FF] text-[#0057D9] px-3 py-1 rounded-full w-fit">
                            <span class="w-2 h-2 rounded-full bg-[#0057D9] animate-pulse"></span>
                            Google Maps API Aktif
                        </span>
                    </div>
                    <div id="admin-live-map" class="w-full h-72 rounded-2xl border border-blue-100 bg-[#EBF3FF] overflow-hidden"></div>
                </div>

                <!-- Monitoring Order Live Table -->
                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A]">Monitoring Order Live</h3>
                            <p class="text-xs text-slate-500">Pantau perjalanan Ojek Motor, Mobil, serta Kirim Paket & Makanan secara real-time</p>
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            <button onclick="filterAdminOrders('all')" id="adm-filter-all" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#081B3A] text-[#FFC700]">Semua</button>
                            <button onclick="filterAdminOrders('motor')" id="adm-filter-motor" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">Ojek Motor</button>
                            <button onclick="filterAdminOrders('mobil')" id="adm-filter-mobil" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">Ojek Mobil</button>
                            <button onclick="filterAdminOrders('paket_makanan')" id="adm-filter-paket_makanan" class="adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">Paket & Makanan</button>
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
                            <tbody id="admin-live-orders-tbody" class="divide-y divide-slate-100 text-xs">
                                @foreach($orders as $ord)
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
                                            <p class="text-[11px] text-slate-400">Mitra: {{ $ord->driver_name ?? 'Mencari...' }}</p>
                                        </td>
                                        <td class="py-3 px-3 text-slate-600 font-medium">{{ $ord->pickup_address }} → {{ $ord->dropoff_address }}</td>
                                        <td class="py-3 px-3 font-extrabold text-[#0F172A]">Rp {{ number_format($ord->fare, 0, ',', '.') }}</td>
                                        <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-full font-extrabold text-[10px] {{ $statusStyle }}">{{ $ord->status_label }}</span></td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Driver Verification Panel -->
                <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex items-center justify-between mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A]">Verifikasi Pendaftaran Mitra Driver Baru</h3>
                            <p class="text-xs text-slate-500">Periksa kelengkapan KTP, SIM, dan STNK calon mitra pengemudi</p>
                        </div>
                        <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-[#FFC700] text-[#0F172A]">{{ $pendingDrivers->count() }} Menunggu</span>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        @forelse($pendingDrivers as $drv)
                            <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                                <div>
                                    <div class="flex items-center justify-between mb-1.5">
                                        <span class="text-[10px] font-extrabold text-slate-400">DRV-{{ $drv->id }}</span>
                                        <span class="text-[10px] font-extrabold bg-[#EBF3FF] text-[#0057D9] px-2 py-0.5 rounded-full">Dokumen Lengkap</span>
                                    </div>
                                    <h4 class="text-sm font-extrabold text-[#0F172A]">{{ $drv->name }}</h4>
                                    <p class="text-xs font-semibold text-slate-600 mt-0.5">{{ $drv->vehicle_type }} • {{ $drv->plate_number }}</p>
                                    <p class="text-[11px] text-slate-400 mt-1">{{ $drv->documents_summary }}</p>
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
                            <div class="col-span-3 text-center py-6 text-xs text-slate-400 font-medium">Semua dokumen calon mitra driver telah diverifikasi.</div>
                        @endforelse
                    </div>
                </div>
            </div>

            <!-- ADMIN SECTION 2: TARIFF MANAGEMENT -->
            <div id="adm-sec-tariffs" class="adm-section hidden bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <h3 class="text-base font-extrabold text-[#0F172A] mb-1">Manajemen Tarif Dasar Wilayah</h3>
                <p class="text-xs text-slate-500 mb-4">Sesuaikan tarif per kilometer untuk 3 layanan inti di wilayah {{ auth()->user()->region ?? 'Jabodetabek' }}</p>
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
                                    <input type="number" name="rate_{{ $svc->service_key }}" value="{{ $svc->rate_per_km }}" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-extrabold focus:outline-none focus:border-[#0057D9]">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-500 mb-1">Tarif Minimum (Rp)</label>
                                    <input type="number" name="min_{{ $svc->service_key }}" value="{{ $svc->min_fare }}" class="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold focus:outline-none focus:border-[#0057D9]">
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
                    @foreach($tickets as $tkt)
                        <div class="p-3.5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <span class="font-extrabold {{ $tkt->status === 'resolved' ? 'text-[#0057D9]' : 'text-red-600' }}">#{{ $tkt->ticket_code }} • {{ $tkt->service_label }}</span>
                                <p class="font-bold text-[#0F172A] mt-0.5">{{ $tkt->subject }}</p>
                                <p class="text-slate-500">Pelapor: {{ $tkt->reporter_name }}</p>
                            </div>
                            @if($tkt->status === 'open')
                                <form method="POST" action="{{ route('admin.tickets.resolve', $tkt->id) }}">
                                    @csrf
                                    <button type="submit" class="px-3.5 py-2 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white font-extrabold transition">Selesaikan</button>
                                </form>
                            @else
                                <span class="px-3 py-1.5 rounded-xl bg-[#EBF3FF] text-[#0057D9] font-extrabold">Selesai</span>
                            @endif
                        </div>
                    @endforeach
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
            btn.className = 'adm-filter px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200';
        });
        document.getElementById(`adm-filter-${filterType}`).className = 'adm-filter px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#081B3A] text-[#FFC700]';

        document.querySelectorAll('.order-row').forEach(row => {
            if (filterType === 'all' || row.dataset.service === filterType) {
                row.classList.remove('hidden');
            } else {
                row.classList.add('hidden');
            }
        });
    }

    const liveOrderMarkers = @json($orders->take(6)->values());

    function initAdminMap() {
        const mapEl = document.getElementById('admin-live-map');
        if (!mapEl || !window.google) return;

        const map = new google.maps.Map(mapEl, {
            center: { lat: -6.2200, lng: 106.8200 },
            zoom: 12,
            mapTypeControl: false,
            streetViewControl: false,
            styles: [
                { featureType: "poi.business", stylers: [{ visibility: "off" }] }
            ]
        });

        const infoWindow = new google.maps.InfoWindow();

        liveOrderMarkers.forEach((ord) => {
            const pickupPos = { lat: Number(ord.pickup_lat), lng: Number(ord.pickup_lng) };
            const dropoffPos = { lat: Number(ord.dropoff_lat), lng: Number(ord.dropoff_lng) };

            const marker = new google.maps.Marker({
                position: pickupPos,
                map: map,
                title: `#${ord.order_code} - ${ord.customer_name}`,
                icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 9,
                    fillColor: ord.service_type === 'paket_makanan' ? '#FFC700' : '#0057D9',
                    fillOpacity: 1,
                    strokeColor: '#081B3A',
                    strokeWeight: 2,
                }
            });

            marker.addListener('click', () => {
                infoWindow.setContent(`
                    <div style="font-family: Plus Jakarta Sans, sans-serif; font-size: 12px; padding: 4px;">
                        <strong style="color:#0057D9">#${ord.order_code}</strong> (${ord.service_type.toUpperCase()})<br/>
                        <b>Customer:</b> ${ord.customer_name}<br/>
                        <b>Driver:</b> ${ord.driver_name || 'Mencari...'}<br/>
                        <b>Rute:</b> ${ord.pickup_address} → ${ord.dropoff_address}
                    </div>
                `);
                infoWindow.open(map, marker);
            });

            if (ord.status === 'in_progress' || ord.status === 'accepted') {
                new google.maps.Polyline({
                    path: [pickupPos, dropoffPos],
                    geodesic: true,
                    strokeColor: '#0057D9',
                    strokeOpacity: 0.85,
                    strokeWeight: 4,
                    map: map,
                });
            }
        });
    }
</script>
<script async defer src="https://maps.googleapis.com/maps/api/js?key={{ $googleMapsApiKey }}&callback=initAdminMap"></script>
@endpush
