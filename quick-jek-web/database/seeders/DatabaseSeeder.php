<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\ServiceSetting;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Core 4 Role Demo Accounts (exact names from prototype)
        $customer = User::updateOrCreate(
            ['email' => 'raka.pratama@quickjek.id'],
            [
                'name' => 'Raka Pratama',
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'phone' => '+62 812-3456-7890',
                'wallet_balance' => 185000,
                'points' => 1240,
                'biometric_enabled' => true,
                'is_active' => true,
            ]
        );

        $driver = User::updateOrCreate(
            ['email' => 'budi.santoso@quickjek.id'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password123'),
                'role' => 'driver',
                'phone' => '+62 813-9876-5432',
                'wallet_balance' => 485000,
                'points' => 450,
                'biometric_enabled' => true,
                'is_active' => true,
                'vehicle_type' => 'Ojek Motor & Paket',
                'vehicle_name' => 'Honda Vario 160',
                'plate_number' => 'B 4829 TYZ',
                'is_online' => true,
                'driver_status' => 'approved',
                'rating' => 4.95,
                'today_income' => 142500,
                'today_trips' => 9,
                'bank_name' => 'BCA',
                'bank_account_number' => '8840192834',
                'bank_account_holder' => 'Budi Santoso',
                'documents_summary' => 'KTP • SIM C • STNK',
                'current_lat' => -6.2088,
                'current_lng' => 106.8229,
            ]
        );

        User::updateOrCreate(
            ['email' => 'anisa@quickjek.id'],
            [
                'name' => 'Anisa Rahmawati',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'phone' => '+62 811-2233-4455',
                'region' => 'Jabodetabek',
                'is_active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'superadmin@quickjek.id'],
            [
                'name' => 'Super Admin Quick Jek',
                'password' => Hash::make('password123'),
                'role' => 'superadmin',
                'phone' => '+62 811-0000-0001',
                'region' => 'Nasional',
                'is_active' => true,
            ]
        );

        // Additional Regional Admins for RBAC table
        $regionalAdmins = [
            ['name' => 'Bagus Saputra', 'email' => 'bagus@quickjek.id', 'region' => 'Surabaya & Malang', 'is_active' => true],
            ['name' => 'Citra Lestari', 'email' => 'citra@quickjek.id', 'region' => 'Bandung Raya', 'is_active' => true],
            ['name' => 'Doni Pratama', 'email' => 'doni@quickjek.id', 'region' => 'Bali & Lombok', 'is_active' => false],
        ];
        foreach ($regionalAdmins as $adm) {
            User::updateOrCreate(
                ['email' => $adm['email']],
                [
                    'name' => $adm['name'],
                    'password' => Hash::make('password123'),
                    'role' => 'admin',
                    'region' => $adm['region'],
                    'is_active' => $adm['is_active'],
                ]
            );
        }

        // Pending Driver Applications for Admin Verification Panel
        $pendingDrivers = [
            ['name' => 'Rizky Ramadhan', 'email' => 'rizky.drv@quickjek.id', 'vehicle_type' => 'Ojek Motor & Paket', 'plate_number' => 'B 3910 KLP', 'documents_summary' => 'KTP • SIM C • STNK', 'current_lat' => -6.1950, 'current_lng' => 106.8200],
            ['name' => 'Hendra Gunawan', 'email' => 'hendra.drv@quickjek.id', 'vehicle_type' => 'Ojek Mobil', 'plate_number' => 'B 1822 UYT', 'documents_summary' => 'KTP • SIM A • STNK', 'current_lat' => -6.2250, 'current_lng' => 106.8090],
            ['name' => 'Ahmad Fauzi', 'email' => 'ahmad.drv@quickjek.id', 'vehicle_type' => 'Ojek Motor & Paket', 'plate_number' => 'B 6511 VBN', 'documents_summary' => 'KTP • SIM C • STNK', 'current_lat' => -6.2400, 'current_lng' => 106.8420],
        ];
        foreach ($pendingDrivers as $pd) {
            User::updateOrCreate(
                ['email' => $pd['email']],
                [
                    'name' => $pd['name'],
                    'password' => Hash::make('password123'),
                    'role' => 'driver',
                    'vehicle_type' => $pd['vehicle_type'],
                    'plate_number' => $pd['plate_number'],
                    'driver_status' => 'pending',
                    'is_online' => false,
                    'documents_summary' => $pd['documents_summary'],
                    'current_lat' => $pd['current_lat'],
                    'current_lng' => $pd['current_lng'],
                ]
            );
        }

        // 2. Service Settings (3 Core Services)
        $services = [
            ['service_key' => 'motor', 'name' => 'Ojek Motor', 'rate_per_km' => 2500, 'min_fare' => 10000, 'commission_percent' => 15, 'gmv_monthly' => 2120000000],
            ['service_key' => 'mobil', 'name' => 'Ojek Mobil', 'rate_per_km' => 5000, 'min_fare' => 20000, 'commission_percent' => 18, 'gmv_monthly' => 1490000000],
            ['service_key' => 'paket_makanan', 'name' => 'Kirim Paket & Makanan', 'rate_per_km' => 3000, 'min_fare' => 12000, 'commission_percent' => 20, 'gmv_monthly' => 1210000000],
        ];
        foreach ($services as $s) {
            ServiceSetting::updateOrCreate(['service_key' => $s['service_key']], $s);
        }

        // 3. Live & Historical Orders
        $orders = [
            [
                'order_code' => 'ORD-915', 'service_type' => 'motor', 'sub_type' => null,
                'customer_id' => $customer->id, 'customer_name' => 'Raka Pratama',
                'driver_id' => $driver->id, 'driver_name' => 'Budi Santoso',
                'pickup_address' => 'Jl. Jenderal Sudirman Kav. 21', 'dropoff_address' => 'Apartemen Taman Rasuna Tower 5',
                'pickup_lat' => -6.2088, 'pickup_lng' => 106.8229, 'dropoff_lat' => -6.2215, 'dropoff_lng' => 106.8350,
                'distance_km' => 4.2, 'fare' => 14000, 'payment_method' => 'QuickPay', 'status' => 'in_progress',
            ],
            [
                'order_code' => 'ORD-914', 'service_type' => 'mobil', 'sub_type' => null,
                'customer_id' => null, 'customer_name' => 'Siti Aminah',
                'driver_id' => null, 'driver_name' => 'Agus Setiawan',
                'pickup_address' => 'Pondok Indah Mall', 'dropoff_address' => 'SCBD Sudirman',
                'pickup_lat' => -6.2655, 'pickup_lng' => 106.7845, 'dropoff_lat' => -6.2248, 'dropoff_lng' => 106.8097,
                'distance_km' => 6.8, 'fare' => 36000, 'payment_method' => 'QuickPay', 'status' => 'in_progress',
            ],
            [
                'order_code' => 'ORD-913', 'service_type' => 'paket_makanan', 'sub_type' => 'Antar Makanan',
                'customer_id' => null, 'customer_name' => 'Kevin Sanjaya',
                'driver_id' => null, 'driver_name' => 'Dedi Kurniawan',
                'pickup_address' => 'Kopi Kenangan Cipete', 'dropoff_address' => 'Kemang Raya No. 18',
                'pickup_lat' => -6.2712, 'pickup_lng' => 106.8080, 'dropoff_lat' => -6.2607, 'dropoff_lng' => 106.8134,
                'distance_km' => 3.5, 'fare' => 16500, 'payment_method' => 'QuickPay', 'item_note' => 'Kopi Kenangan Mantan 2x, Es Kurangi', 'status' => 'searching',
            ],
            [
                'order_code' => 'ORD-912', 'service_type' => 'motor', 'sub_type' => null,
                'customer_id' => null, 'customer_name' => 'Larasati',
                'driver_id' => null, 'driver_name' => 'Eko Prasetyo',
                'pickup_address' => 'Stasiun Tebet', 'dropoff_address' => 'Kuningan City',
                'pickup_lat' => -6.2261, 'pickup_lng' => 106.8583, 'dropoff_lat' => -6.2249, 'dropoff_lng' => 106.8295,
                'distance_km' => 3.8, 'fare' => 12000, 'payment_method' => 'QuickPay', 'status' => 'completed',
            ],
            [
                'order_code' => 'ORD-902', 'service_type' => 'motor', 'sub_type' => null,
                'customer_id' => $customer->id, 'customer_name' => 'Raka Pratama',
                'driver_id' => $driver->id, 'driver_name' => 'Budi Santoso',
                'pickup_address' => 'Jl. Sudirman', 'dropoff_address' => 'Stasiun Gambir',
                'pickup_lat' => -6.2088, 'pickup_lng' => 106.8229, 'dropoff_lat' => -6.1767, 'dropoff_lng' => 106.8306,
                'distance_km' => 4.5, 'fare' => 14000, 'payment_method' => 'QuickPay', 'status' => 'completed',
            ],
            [
                'order_code' => 'ORD-885', 'service_type' => 'paket_makanan', 'sub_type' => 'Antar Makanan',
                'customer_id' => $customer->id, 'customer_name' => 'Raka Pratama',
                'driver_id' => $driver->id, 'driver_name' => 'Budi Santoso',
                'pickup_address' => 'Sate Khas Senayan', 'dropoff_address' => 'Menara Astra',
                'pickup_lat' => -6.2273, 'pickup_lng' => 106.8012, 'dropoff_lat' => -6.2073, 'dropoff_lng' => 106.8214,
                'distance_km' => 3.9, 'fare' => 18000, 'payment_method' => 'QuickPay', 'item_note' => 'Sate Ayam 10 Tusuk + Lontong', 'status' => 'completed',
            ],
        ];
        foreach ($orders as $ord) {
            Order::updateOrCreate(['order_code' => $ord['order_code']], $ord);
        }

        // 4. Support Tickets
        $tickets = [
            ['ticket_code' => 'TKT-104', 'service_label' => 'Paket & Makanan', 'subject' => 'Restoran tutup saat driver tiba di lokasi', 'reporter_name' => 'Dimas Anggara', 'status' => 'open'],
            ['ticket_code' => 'TKT-103', 'service_label' => 'Ojek Motor', 'subject' => 'Barang tertinggal di motor mitra (jaket biru)', 'reporter_name' => 'Nadia Kusuma', 'status' => 'open'],
            ['ticket_code' => 'TKT-102', 'service_label' => 'Ojek Mobil', 'subject' => 'Penyesuaian biaya tol masuk ke tagihan QuickPay', 'reporter_name' => 'Clara Wijaya', 'status' => 'open'],
        ];
        foreach ($tickets as $t) {
            SupportTicket::updateOrCreate(['ticket_code' => $t['ticket_code']], $t);
        }
    }
}
