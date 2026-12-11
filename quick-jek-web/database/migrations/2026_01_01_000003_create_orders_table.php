<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_code')->unique();
            $table->string('service_type'); // motor, mobil, paket_makanan
            $table->string('sub_type')->nullable(); // Kirim Paket, Antar Makanan
            $table->foreignId('customer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('customer_name');
            $table->foreignId('driver_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('driver_name')->nullable();
            $table->string('pickup_address');
            $table->string('dropoff_address');
            $table->decimal('pickup_lat', 10, 7)->default(-6.2088000);
            $table->decimal('pickup_lng', 10, 7)->default(106.8229000);
            $table->decimal('dropoff_lat', 10, 7)->default(-6.2241000);
            $table->decimal('dropoff_lng', 10, 7)->default(106.8358000);
            $table->decimal('distance_km', 6, 2)->default(4.2);
            $table->unsignedInteger('fare');
            $table->string('payment_method')->default('QuickPay');
            $table->text('item_note')->nullable();
            $table->string('status')->default('searching'); // searching, accepted, arrived_pickup, in_progress, completed, cancelled
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
