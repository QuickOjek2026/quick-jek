# Quick Jek — Ekosistem Aplikasi Ojek Online (4 Role)

Aplikasi ojek online **Quick Jek** dengan 3 layanan utama (**Ojek Motor**, **Ojek Mobil**, **Paket & Makanan 2-in-1**), 4 role (**Penumpang**, **Driver**, **Admin Operasional**, **Super Admin**), dan integrasi **Google Maps API**.

## Struktur Project

1. **`quick-jek-web/`** — **Laravel 12 (Web Admin, Super Admin & REST API Backend)**
   - Portal Login/Daftar, Dashboard **Admin Operasional** (Monitoring Order Live + Google Maps, Verifikasi Driver Baru, Tarif 3 Layanan, Keluhan & Tiket), Dashboard **Super Admin** (Ringkasan Eksekutif, Performa Layanan, Peta Cakupan Google Maps, Komisi Global, Manajemen RBAC Admin).
   - REST API (`/api/v1/...`) untuk kedua aplikasi React Native.
2. **`quick-jek-passenger/`** — **React Native (Expo) Khusus Penumpang**
   - Login/Daftar + Biometrik, Beranda QuickPay, 3 Layanan Utama, Booking Sheet & Live Tracking **Google Maps**, Riwayat Pesanan, Chat, Profil & Pengaturan Keamanan (Biometrik, Ubah Password, Logout).
3. **`quick-jek-driver/`** — **React Native (Expo) Khusus Driver (Mitra Pengemudi)**
   - Login/Daftar Mitra, Toggle ONLINE/OFFLINE, Order Radar (Terima/Tolak), Navigasi **Google Maps** & Progres Perjalanan, Insentif Harian, Dompet & Penarikan Saldo, Riwayat, Pengaturan Akun (Ubah Rekening, Ubah Password, Logout, Tutup Akun Permanen).

## Cara Menjalankan

### 1. Aplikasi Web & API Backend (Laravel)
```powershell
cd "quick-jek-web"
php artisan serve --host=127.0.0.1 --port=8000
```
Buka di browser: `http://127.0.0.1:8000`

**Akun Demo Web:**
- **Admin Operasional:** `anisa@quickjek.id` / `password123`
- **Super Admin:** `superadmin@quickjek.id` / `password123`

### 2. Aplikasi Mobile Penumpang (React Native / Expo)
```powershell
cd "quick-jek-passenger"
npm install
npx expo start
```
**Akun Demo Penumpang:** `raka.pratama@quickjek.id` / `password123`

### 3. Aplikasi Mobile Driver (React Native / Expo)
```powershell
cd "quick-jek-driver"
npm install
npx expo start
```
**Akun Demo Driver:** `budi.santoso@quickjek.id` / `password123`

## Konfigurasi Google Maps API
- **Laravel Web:** `quick-jek-web/.env` (`GOOGLE_MAPS_API_KEY`)
- **React Native Penumpang:** `quick-jek-passenger/app.json` & `quick-jek-passenger/src/config.js`
- **React Native Driver:** `quick-jek-driver/app.json` & `quick-jek-driver/src/config.js`
