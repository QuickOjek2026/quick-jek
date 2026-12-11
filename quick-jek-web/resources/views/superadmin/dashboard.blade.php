@extends('layouts.app')

@section('title', 'Super Admin Pusat — Quick Jek')

@section('content')
<section class="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 animate-fade-in">
    <div class="flex flex-col lg:flex-row gap-6">

        <!-- Super Admin Sidebar -->
        <aside class="w-full lg:w-64 shrink-0">
            <div class="bg-[#081B3A] text-white rounded-3xl p-4 shadow-soft">
                <div class="flex items-center gap-3 pb-4 mb-4 border-b border-white/10">
                    <div class="w-10 h-10 rounded-2xl bg-[#FFC700] text-[#0F172A] flex items-center justify-center">
                        <i data-lucide="crown" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-[10px] font-extrabold uppercase tracking-wider text-[#FFC700]">Super Admin Pusat</p>
                        <h2 class="text-sm font-extrabold">Executive Control</h2>
                    </div>
                </div>

                <nav class="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    <a href="#sec-exec" onclick="highlightSaNav(this)" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold bg-[#FFC700] text-[#0F172A] whitespace-nowrap transition">
                        <i data-lucide="bar-chart-3" class="w-4 h-4"></i>
                        <span>Ringkasan Eksekutif</span>
                    </a>
                    <a href="#sec-rbac" onclick="highlightSaNav(this)" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-blue-100 hover:bg-white/10 whitespace-nowrap transition">
                        <i data-lucide="user-cog" class="w-4 h-4"></i>
                        <span>Manajemen Admin & Role</span>
                    </a>
                    <a href="#sec-commission" onclick="highlightSaNav(this)" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-blue-100 hover:bg-white/10 whitespace-nowrap transition">
                        <i data-lucide="percent" class="w-4 h-4"></i>
                        <span>Komisi & Tarif Global</span>
                    </a>
                </nav>
            </div>
        </aside>

        <!-- Super Admin Main Content -->
        <div class="flex-1 space-y-6">
            <!-- Executive KPI Cards -->
            <div id="sec-exec" class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Total GMV (Bulan Ini)</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">Rp 4,82 M</p>
                    <span class="text-[11px] font-bold text-[#0057D9]">↑ 18.4% MoM</span>
                </div>
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Pendapatan Bersih (Komisi)</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0057D9] mt-1">Rp 845,2 Jt</p>
                    <span class="text-[11px] font-bold text-slate-500">Rata-rata 17.5% fee</span>
                </div>
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Total Pengguna Aktif</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">128.450</p>
                    <span class="text-[11px] font-bold text-amber-600">Customer & Mitra</span>
                </div>
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Admin Wilayah Aktif</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">{{ $activeAdminsCount }}</p>
                    <span class="text-[11px] font-bold text-slate-500">Seluruh Indonesia</span>
                </div>
            </div>

            <!-- Revenue Visualization Chart per 3 Core Services -->
            <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                    <div>
                        <h3 class="text-base font-extrabold text-[#0F172A]">Performa Pendapatan per Layanan Utama</h3>
                        <p class="text-xs text-slate-500">Distribusi transaksi & komisi dari 3 pilar layanan Quick Jek</p>
                    </div>
                    <span class="text-xs font-extrabold px-3 py-1 rounded-full bg-[#EBF3FF] text-[#0057D9] w-fit">Periode: Desember 2026</span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-5 items-end pt-2">
                    <div class="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5">
                                <i data-lucide="bike" class="w-4 h-4 text-[#0057D9]"></i> Ojek Motor
                            </span>
                            <span class="text-xs font-extrabold text-[#0057D9]">44%</span>
                        </div>
                        <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden mb-2">
                            <div class="h-full bg-[#0057D9] rounded-full" style="width: 82%"></div>
                        </div>
                        <div class="flex justify-between text-[11px]">
                            <span class="text-slate-500">GMV: Rp 2,12 M</span>
                            <span class="font-bold text-[#0F172A]">Komisi: {{ $services['motor']->commission_percent ?? 15 }}%</span>
                        </div>
                    </div>

                    <div class="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5">
                                <i data-lucide="car" class="w-4 h-4 text-[#081B3A]"></i> Ojek Mobil
                            </span>
                            <span class="text-xs font-extrabold text-[#081B3A]">31%</span>
                        </div>
                        <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden mb-2">
                            <div class="h-full bg-[#081B3A] rounded-full" style="width: 64%"></div>
                        </div>
                        <div class="flex justify-between text-[11px]">
                            <span class="text-slate-500">GMV: Rp 1,49 M</span>
                            <span class="font-bold text-[#0F172A]">Komisi: {{ $services['mobil']->commission_percent ?? 18 }}%</span>
                        </div>
                    </div>

                    <div class="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5">
                                <i data-lucide="package-open" class="w-4 h-4 text-amber-500"></i> Paket & Makanan
                            </span>
                            <span class="text-xs font-extrabold text-amber-600">25%</span>
                        </div>
                        <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden mb-2">
                            <div class="h-full bg-[#FFC700] rounded-full" style="width: 55%"></div>
                        </div>
                        <div class="flex justify-between text-[11px]">
                            <span class="text-slate-500">GMV: Rp 1,21 M</span>
                            <span class="font-bold text-[#0F172A]">Komisi: {{ $services['paket_makanan']->commission_percent ?? 20 }}%</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- National Operational Coverage Map (Google Maps) -->
            <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <div class="flex items-center justify-between mb-3">
                    <div>
                        <h3 class="text-base font-extrabold text-[#0F172A]">Peta Cakupan Wilayah Operasional (Google Maps)</h3>
                        <p class="text-xs text-slate-500">Sebaran wilayah operasional aktif Quick Jek di seluruh Indonesia</p>
                    </div>
                    <span class="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#FFC700] text-[#0F172A]">Google Maps Live</span>
                </div>
                <div id="superadmin-map" class="w-full h-60 rounded-2xl border border-blue-100 bg-[#EBF3FF] overflow-hidden"></div>
            </div>

            <!-- Bottom Grid: Global Commission Settings & RBAC Admin Management -->
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">

                <!-- Global Commission Configuration (5 Cols) -->
                <div id="sec-commission" class="xl:col-span-5 bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <h3 class="text-base font-extrabold text-[#0F172A] mb-1">Komisi Platform per Layanan</h3>
                    <p class="text-xs text-slate-500 mb-4">Atur potongan komisi aplikasi dari setiap transaksi sukses</p>

                    <form method="POST" action="{{ route('superadmin.commissions.update') }}" class="space-y-3.5">
                        @csrf
                        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                            <div>
                                <p class="text-xs font-extrabold text-[#0F172A]">1. Ojek Motor</p>
                                <p class="text-[11px] text-slate-400">Potongan aplikasi per trip</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <input type="number" name="comm_motor" value="{{ $services['motor']->commission_percent ?? 15 }}" min="5" max="40" class="w-16 text-center font-extrabold text-sm bg-white border border-slate-300 rounded-xl py-1.5 focus:outline-none focus:border-[#0057D9]">
                                <span class="text-xs font-bold text-slate-500">%</span>
                            </div>
                        </div>

                        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                            <div>
                                <p class="text-xs font-extrabold text-[#0F172A]">2. Ojek Mobil</p>
                                <p class="text-[11px] text-slate-400">Potongan aplikasi per trip</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <input type="number" name="comm_mobil" value="{{ $services['mobil']->commission_percent ?? 18 }}" min="5" max="40" class="w-16 text-center font-extrabold text-sm bg-white border border-slate-300 rounded-xl py-1.5 focus:outline-none focus:border-[#0057D9]">
                                <span class="text-xs font-bold text-slate-500">%</span>
                            </div>
                        </div>

                        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                            <div>
                                <p class="text-xs font-extrabold text-[#0F172A]">3. Kirim Paket & Makanan</p>
                                <p class="text-[11px] text-slate-400">Potongan aplikasi gabungan</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <input type="number" name="comm_paket" value="{{ $services['paket_makanan']->commission_percent ?? 20 }}" min="5" max="40" class="w-16 text-center font-extrabold text-sm bg-white border border-slate-300 rounded-xl py-1.5 focus:outline-none focus:border-[#0057D9]">
                                <span class="text-xs font-bold text-slate-500">%</span>
                            </div>
                        </div>

                        <button type="submit" class="w-full py-3 rounded-2xl bg-[#0057D9] hover:bg-[#081B3A] text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2">
                            <i data-lucide="save" class="w-4 h-4"></i>
                            <span>Simpan Pengaturan Komisi</span>
                        </button>
                    </form>
                </div>

                <!-- RBAC Admin Management Table (7 Cols) -->
                <div id="sec-rbac" class="xl:col-span-7 bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A]">Manajemen Akun Admin & Role (RBAC)</h3>
                            <p class="text-xs text-slate-500">Kelola hak akses Admin Operasional per wilayah</p>
                        </div>
                        <button onclick="openAddAdminModal()" class="px-3.5 py-2 rounded-xl bg-[#FFC700] hover:bg-[#FACC15] text-[#0F172A] text-xs font-extrabold flex items-center gap-1.5 transition shadow-xs">
                            <i data-lucide="user-plus" class="w-3.5 h-3.5"></i>
                            <span>+ Tambah Admin Baru</span>
                        </button>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase">
                                    <th class="py-2.5 px-2">Nama Admin</th>
                                    <th class="py-2.5 px-2">Wilayah Tugas</th>
                                    <th class="py-2.5 px-2">Hak Akses</th>
                                    <th class="py-2.5 px-2">Status</th>
                                    <th class="py-2.5 px-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100 text-xs">
                                @foreach($admins as $adm)
                                    <tr class="hover:bg-slate-50/80 transition">
                                        <td class="py-3 px-2">
                                            <p class="font-extrabold text-[#0F172A]">{{ $adm->name }}</p>
                                            <p class="text-[11px] text-slate-400">{{ $adm->email }}</p>
                                        </td>
                                        <td class="py-3 px-2 font-semibold text-slate-600">{{ $adm->region ?? 'Jabodetabek' }}</td>
                                        <td class="py-3 px-2"><span class="px-2 py-0.5 rounded-lg bg-[#EBF3FF] text-[#0057D9] font-bold text-[11px]">Admin Operasional</span></td>
                                        <td class="py-3 px-2">
                                            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold {{ $adm->is_active ? 'bg-[#FFC700] text-[#0F172A]' : 'bg-slate-200 text-slate-500' }}">
                                                {{ $adm->is_active ? 'Aktif' : 'Nonaktif' }}
                                            </span>
                                        </td>
                                        <td class="py-3 px-2 text-right">
                                            <form method="POST" action="{{ route('superadmin.admins.toggle', $adm->id) }}" class="inline">
                                                @csrf
                                                <button type="submit" class="text-[11px] font-extrabold text-[#0057D9] hover:underline">
                                                    {{ $adm->is_active ? 'Nonaktifkan' : 'Aktifkan' }}
                                                </button>
                                            </form>
                                        </td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- MODAL: ADD NEW ADMIN -->
<div id="modal-add-admin" class="hidden fixed inset-0 bg-[#081B3A]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl animate-fade-in">
        <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-[#0F172A]">Tambah Akun Admin Wilayah</h3>
            <button onclick="closeAddAdminModal()" class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        </div>
        <form method="POST" action="{{ route('superadmin.admins.store') }}" class="space-y-3 text-xs">
            @csrf
            <div>
                <label class="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
                <input type="text" name="name" required placeholder="Contoh: Hendra Wijaya" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0057D9]">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Email Operasional</label>
                <input type="email" name="email" required placeholder="hendra@quickjek.id" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0057D9]">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Wilayah Operasional</label>
                <select name="region" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0057D9] bg-white">
                    <option value="Surabaya & Sidoarjo">Surabaya & Sidoarjo</option>
                    <option value="Bandung Raya">Bandung Raya</option>
                    <option value="Medan & Deli Serdang">Medan & Deli Serdang</option>
                    <option value="Makassar">Makassar</option>
                </select>
            </div>
            <div class="pt-2 flex justify-end gap-2">
                <button type="button" onclick="closeAddAdminModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
                <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0057D9] text-white font-extrabold hover:bg-[#081B3A]">Simpan Admin</button>
            </div>
        </form>
    </div>
</div>
@endsection

@push('scripts')
<script>
    function highlightSaNav(el) {
        document.querySelectorAll('.sa-nav').forEach(btn => {
            btn.className = 'sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-blue-100 hover:bg-white/10 whitespace-nowrap transition';
        });
        el.className = 'sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold bg-[#FFC700] text-[#0F172A] whitespace-nowrap transition';
    }
    function openAddAdminModal() { document.getElementById('modal-add-admin').classList.remove('hidden'); }
    function closeAddAdminModal() { document.getElementById('modal-add-admin').classList.add('hidden'); }

    function initSuperAdminMap() {
        const mapEl = document.getElementById('superadmin-map');
        if (!mapEl || !window.google) return;

        const map = new google.maps.Map(mapEl, {
            center: { lat: -6.8, lng: 110.5 },
            zoom: 6,
            mapTypeControl: false,
            streetViewControl: false,
        });

        const hubs = [
            { name: 'Jabodetabek (Anisa Rahmawati)', lat: -6.2088, lng: 106.8456, active: true },
            { name: 'Bandung Raya (Citra Lestari)', lat: -6.9175, lng: 107.6191, active: true },
            { name: 'Surabaya & Malang (Bagus Saputra)', lat: -7.2575, lng: 112.7521, active: true },
            { name: 'Bali & Lombok (Doni Pratama)', lat: -8.6705, lng: 115.2126, active: false },
        ];

        const infoWindow = new google.maps.InfoWindow();
        hubs.forEach(hub => {
            const marker = new google.maps.Marker({
                position: { lat: hub.lat, lng: hub.lng },
                map: map,
                title: hub.name,
                icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 10,
                    fillColor: hub.active ? '#FFC700' : '#94A3B8',
                    fillOpacity: 1,
                    strokeColor: '#0057D9',
                    strokeWeight: 3,
                }
            });
            marker.addListener('click', () => {
                infoWindow.setContent(`<div style="font-size:12px;font-weight:700;color:#081B3A">${hub.name}</div>`);
                infoWindow.open(map, marker);
            });
        });
    }
</script>
<script async defer src="https://maps.googleapis.com/maps/api/js?key={{ $googleMapsApiKey }}&callback=initSuperAdminMap"></script>
@endpush
