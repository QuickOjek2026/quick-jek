@extends('layouts.app')

@section('title', 'Super Admin Pusat — Quick Jek')

@section('content')
<section class="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6">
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
                    <a href="#sec-exec" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold bg-[#FFC700] text-[#0F172A] whitespace-nowrap transition">
                        <i data-lucide="bar-chart-3" class="w-4 h-4"></i>
                        <span>Ringkasan Eksekutif</span>
                    </a>
                    <a href="#sec-promos" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-blue-100 hover:bg-white/10 whitespace-nowrap transition">
                        <i data-lucide="ticket" class="w-4 h-4"></i>
                        <span>Manajemen Kode Promo</span>
                    </a>
                    <a href="#sec-rbac" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-blue-100 hover:bg-white/10 whitespace-nowrap transition">
                        <i data-lucide="user-cog" class="w-4 h-4"></i>
                        <span>Manajemen Admin & Role</span>
                    </a>
                    <a href="#sec-commission" class="sa-nav flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-blue-100 hover:bg-white/10 whitespace-nowrap transition">
                        <i data-lucide="percent" class="w-4 h-4"></i>
                        <span>Komisi & Tarif Global</span>
                    </a>
                </nav>
            </div>
        </aside>

        <!-- Super Admin Main Content -->
        <div class="flex-1 space-y-6">
            <!-- Real Executive KPI Cards -->
            <div id="sec-exec" class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Total GMV Selesai</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">Rp {{ number_format($totalGmv, 0, ',', '.') }}</p>
                    <span class="text-[11px] font-bold text-[#0057D9]">Data real-time</span>
                </div>
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Kode Promo Aktif</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0057D9] mt-1">{{ $promos->where('is_active', true)->count() }}</p>
                    <span class="text-[11px] font-bold text-slate-500">Dari {{ $promos->count() }} total promo</span>
                </div>
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Pengguna & Mitra</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">{{ $totalUsers }}</p>
                    <span class="text-[11px] font-bold text-amber-600">Penumpang & Driver</span>
                </div>
                <div class="bg-white p-4 rounded-3xl shadow-soft border border-slate-100">
                    <span class="text-xs font-bold text-slate-500">Admin Wilayah Aktif</span>
                    <p class="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">{{ $activeAdminsCount }}</p>
                    <span class="text-[11px] font-bold text-slate-500">Seluruh Indonesia</span>
                </div>
            </div>

            <!-- National Operational Coverage Map (Leaflet + CartoDB Voyager — Free, No Watermark) -->
            <div class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <div class="flex items-center justify-between mb-3">
                    <div>
                        <h3 class="text-base font-extrabold text-[#0F172A]">Peta Pantauan Operasional Nasional</h3>
                        <p class="text-xs text-slate-500">Sebaran order aktif Quick Jek secara real-time</p>
                    </div>
                    <span class="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#FFC700] text-[#0F172A]">Live Map</span>
                </div>
                <div id="superadmin-map" class="w-full h-60 rounded-2xl border border-blue-100 overflow-hidden"></div>
            </div>

            <!-- PROMO CODE MANAGEMENT SECTION -->
            <div id="sec-promos" class="bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                        <h3 class="text-base font-extrabold text-[#0F172A]">Manajemen Kode Promo Penumpang</h3>
                        <p class="text-xs text-slate-500">Tambah, tampilkan (Aktifkan), sembunyikan (Nonaktifkan), atau hapus kode promo secara langsung</p>
                    </div>
                    <button onclick="document.getElementById('modal-add-promo').classList.remove('hidden')" class="px-3.5 py-2 rounded-xl bg-[#0057D9] hover:bg-[#081B3A] text-white text-xs font-extrabold flex items-center gap-1.5 transition">
                        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                        <span>+ Tambah Kode Promo</span>
                    </button>
                </div>

                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase">
                                <th class="py-2.5 px-2">Kode Promo</th>
                                <th class="py-2.5 px-2">Judul Promo</th>
                                <th class="py-2.5 px-2">Diskon</th>
                                <th class="py-2.5 px-2">Status di Aplikasi</th>
                                <th class="py-2.5 px-2 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-xs">
                            @forelse($promos as $promo)
                                <tr class="hover:bg-slate-50/80 transition">
                                    <td class="py-3 px-2 font-extrabold text-[#0057D9]">{{ $promo->code }}</td>
                                    <td class="py-3 px-2">
                                        <p class="font-bold text-[#0F172A]">{{ $promo->title }}</p>
                                        @if($promo->description)<p class="text-[11px] text-slate-400">{{ $promo->description }}</p>@endif
                                    </td>
                                    <td class="py-3 px-2 font-bold text-[#0F172A]">{{ $promo->discount_percent }}% (maks Rp {{ number_format($promo->max_discount, 0, ',', '.') }})</td>
                                    <td class="py-3 px-2">
                                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold {{ $promo->is_active ? 'bg-[#FFC700] text-[#0F172A]' : 'bg-slate-200 text-slate-500' }}">
                                            {{ $promo->is_active ? 'Aktif (Tampil)' : 'Nonaktif (Sembunyi)' }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-2 text-right space-x-2">
                                        <form method="POST" action="{{ route('superadmin.promos.toggle', $promo->id) }}" class="inline">
                                            @csrf
                                            <button type="submit" class="text-[11px] font-extrabold text-[#0057D9] hover:underline">
                                                {{ $promo->is_active ? 'Nonaktifkan' : 'Aktifkan' }}
                                            </button>
                                        </form>
                                        <form method="POST" action="{{ route('superadmin.promos.delete', $promo->id) }}" class="inline" onsubmit="return confirm('Hapus kode promo {{ $promo->code }}?')">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="text-[11px] font-extrabold text-red-600 hover:underline">Hapus</button>
                                        </form>
                                    </td>
                                </tr>
                            @empty
                                <tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada kode promo. Klik "+ Tambah Kode Promo" untuk membuat.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Bottom Grid: Global Commission Settings & RBAC Admin Management -->
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">

                <!-- Global Commission Configuration -->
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
                                <input type="number" name="comm_motor" value="{{ $services['motor']->commission_percent ?? 15 }}" min="5" max="40" class="w-16 text-center font-extrabold text-sm bg-white border border-slate-300 rounded-xl py-1.5">
                                <span class="text-xs font-bold text-slate-500">%</span>
                            </div>
                        </div>

                        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                            <div>
                                <p class="text-xs font-extrabold text-[#0F172A]">2. Ojek Mobil</p>
                                <p class="text-[11px] text-slate-400">Potongan aplikasi per trip</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <input type="number" name="comm_mobil" value="{{ $services['mobil']->commission_percent ?? 18 }}" min="5" max="40" class="w-16 text-center font-extrabold text-sm bg-white border border-slate-300 rounded-xl py-1.5">
                                <span class="text-xs font-bold text-slate-500">%</span>
                            </div>
                        </div>

                        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                            <div>
                                <p class="text-xs font-extrabold text-[#0F172A]">3. Kirim Paket & Makanan</p>
                                <p class="text-[11px] text-slate-400">Potongan aplikasi gabungan</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <input type="number" name="comm_paket" value="{{ $services['paket_makanan']->commission_percent ?? 20 }}" min="5" max="40" class="w-16 text-center font-extrabold text-sm bg-white border border-slate-300 rounded-xl py-1.5">
                                <span class="text-xs font-bold text-slate-500">%</span>
                            </div>
                        </div>

                        <button type="submit" class="w-full py-3 rounded-2xl bg-[#0057D9] hover:bg-[#081B3A] text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2">
                            <i data-lucide="save" class="w-4 h-4"></i>
                            <span>Simpan Pengaturan Komisi</span>
                        </button>
                    </form>
                </div>

                <!-- RBAC Admin Management Table -->
                <div id="sec-rbac" class="xl:col-span-7 bg-white rounded-3xl p-5 shadow-soft border border-slate-100">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div>
                            <h3 class="text-base font-extrabold text-[#0F172A]">Manajemen Akun Admin & Role (RBAC)</h3>
                            <p class="text-xs text-slate-500">Tambahkan dan kelola hak akses Admin Operasional per wilayah</p>
                        </div>
                        <button onclick="document.getElementById('modal-add-admin').classList.remove('hidden')" class="px-3.5 py-2 rounded-xl bg-[#FFC700] hover:bg-[#FACC15] text-[#0F172A] text-xs font-extrabold flex items-center gap-1.5 transition">
                            <i data-lucide="user-plus" class="w-3.5 h-3.5"></i>
                            <span>+ Tambah Admin Baru</span>
                        </button>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase">
                                    <th class="py-2.5 px-2">Nama Admin</th>
                                    <th class="py-2.5 px-2">Wilayah</th>
                                    <th class="py-2.5 px-2">Status</th>
                                    <th class="py-2.5 px-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100 text-xs">
                                @forelse($admins as $adm)
                                    <tr class="hover:bg-slate-50/80 transition">
                                        <td class="py-3 px-2">
                                            <p class="font-extrabold text-[#0F172A]">{{ $adm->name }}</p>
                                            <p class="text-[11px] text-slate-400">{{ $adm->email }}</p>
                                        </td>
                                        <td class="py-3 px-2 font-semibold text-slate-600">{{ $adm->region ?? '-' }}</td>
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
                                @empty
                                    <tr><td colspan="4" class="py-6 text-center text-slate-400">Belum ada Admin Wilayah terdaftar.</td></tr>
                                @endforelse
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- MODAL: ADD NEW PROMO -->
<div id="modal-add-promo" class="hidden fixed inset-0 bg-[#081B3A]/60 z-50 flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
        <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-[#0F172A]">Tambah Kode Promo Baru</h3>
            <button onclick="document.getElementById('modal-add-promo').classList.add('hidden')" class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        </div>
        <form method="POST" action="{{ route('superadmin.promos.store') }}" class="space-y-3 text-xs">
            @csrf
            <div>
                <label class="block font-bold text-slate-700 mb-1">Kode Promo</label>
                <input type="text" name="code" required placeholder="Contoh: QUICKJEKHEMAT" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-extrabold">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Judul Promo</label>
                <input type="text" name="title" required placeholder="Contoh: Diskon 30% Ojek Motor & Mobil!" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Keterangan (Opsional)</label>
                <input type="text" name="description" placeholder="Berlaku untuk pembayaran QuickPay" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200">
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Diskon (%)</label>
                    <input type="number" name="discount_percent" required min="1" max="90" value="25" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold">
                </div>
                <div>
                    <label class="block font-bold text-slate-700 mb-1">Maks. Potongan (Rp)</label>
                    <input type="number" name="max_discount" required min="1000" value="15000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold">
                </div>
            </div>
            <div class="pt-2 flex justify-end gap-2">
                <button type="button" onclick="document.getElementById('modal-add-promo').classList.add('hidden')" class="px-4 py-2.5 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
                <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0057D9] text-white font-extrabold">Simpan & Aktifkan</button>
            </div>
        </form>
    </div>
</div>

<!-- MODAL: ADD NEW ADMIN -->
<div id="modal-add-admin" class="hidden fixed inset-0 bg-[#081B3A]/60 z-50 flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
        <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-[#0F172A]">Tambah Akun Admin Wilayah</h3>
            <button onclick="document.getElementById('modal-add-admin').classList.add('hidden')" class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        </div>
        <form method="POST" action="{{ route('superadmin.admins.store') }}" class="space-y-3 text-xs">
            @csrf
            <div>
                <label class="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
                <input type="text" name="name" required placeholder="Nama admin operasional" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Email Operasional</label>
                <input type="email" name="email" required placeholder="admin@quickjek.id" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Password</label>
                <input type="password" name="password" required minlength="6" placeholder="Minimal 6 karakter" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200">
            </div>
            <div>
                <label class="block font-bold text-slate-700 mb-1">Wilayah Operasional</label>
                <input type="text" name="region" required placeholder="Contoh: Gresik & Surabaya" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200">
            </div>
            <div class="pt-2 flex justify-end gap-2">
                <button type="button" onclick="document.getElementById('modal-add-admin').classList.add('hidden')" class="px-4 py-2.5 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
                <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0057D9] text-white font-extrabold">Simpan Admin</button>
            </div>
        </form>
    </div>
</div>
@endsection

@push('scripts')
<script>
    document.addEventListener('DOMContentLoaded', () => {
        const map = L.map('superadmin-map').setView([-7.1568, 112.6555], 6);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);

        const pickupSignSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="52" viewBox="0 0 64 90">
            <rect x="29" y="54" width="6" height="34" rx="3" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
            <circle cx="32" cy="30" r="28" fill="#FF6B1A" stroke="#FFFFFF" stroke-width="2.5"/>
            <text x="32" y="27" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="13">Pick up</text>
            <text x="32" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="13">point</text>
        </svg>`;
        const pickupIcon = L.divIcon({ className: '', html: pickupSignSvg, iconSize: [38, 52], iconAnchor: [19, 50] });

        const activeOrders = @json($activeOrders->values());
        activeOrders.forEach(ord => {
            L.marker([Number(ord.pickup_lat), Number(ord.pickup_lng)], { icon: pickupIcon })
                .bindPopup(`<b>#${ord.order_code}</b> • ${ord.customer_name}`)
                .addTo(map);
        });
    });
</script>
@endpush
