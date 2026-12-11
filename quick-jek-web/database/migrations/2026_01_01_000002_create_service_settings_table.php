<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_settings', function (Blueprint $table) {
            $table->id();
            $table->string('service_key')->unique(); // motor, mobil, paket_makanan
            $table->string('name');
            $table->unsignedInteger('rate_per_km');
            $table->unsignedInteger('min_fare');
            $table->unsignedTinyInteger('commission_percent')->default(15);
            $table->unsignedBigInteger('gmv_monthly')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_settings');
    }
};
