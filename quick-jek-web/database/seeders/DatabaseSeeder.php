<?php

namespace Database\Seeders;

use App\Models\ServiceSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Production: ONLY Super Admin account is seeded. No demo accounts, no demo orders.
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

        // 3 Core Service Tariffs (Initial Production Configuration)
        $services = [
            ['service_key' => 'motor', 'name' => 'Ojek Motor', 'rate_per_km' => 2500, 'min_fare' => 10000, 'commission_percent' => 15, 'gmv_monthly' => 0],
            ['service_key' => 'mobil', 'name' => 'Ojek Mobil', 'rate_per_km' => 5000, 'min_fare' => 20000, 'commission_percent' => 18, 'gmv_monthly' => 0],
            ['service_key' => 'paket_makanan', 'name' => 'Kirim Paket & Makanan', 'rate_per_km' => 3000, 'min_fare' => 12000, 'commission_percent' => 20, 'gmv_monthly' => 0],
        ];
        foreach ($services as $s) {
            ServiceSetting::updateOrCreate(['service_key' => $s['service_key']], $s);
        }
    }
}
