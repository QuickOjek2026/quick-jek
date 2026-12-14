<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('pickup_barcode_enabled')->default(true)->after('biometric_enabled');
            $table->timestamp('driver_session_expires_at')->nullable()->after('api_token');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->unsignedBigInteger('offered_driver_id')->nullable()->after('driver_id');
            $table->timestamp('offer_expires_at')->nullable()->after('offered_driver_id');
            $table->text('rejected_driver_ids')->nullable()->after('offer_expires_at');
            $table->boolean('pickup_barcode_required')->default(false)->after('status');
            $table->string('pickup_barcode', 32)->nullable()->after('pickup_barcode_required');
            $table->boolean('pickup_barcode_verified')->default(false)->after('pickup_barcode');
            $table->string('promo_code', 50)->nullable()->after('payment_method');
            $table->unsignedInteger('discount_amount')->default(0)->after('promo_code');
        });

        Schema::create('promos', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('title');
            $table->string('description')->nullable();
            $table->unsignedTinyInteger('discount_percent')->default(10);
            $table->unsignedInteger('max_discount')->default(15000);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('promos');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'offered_driver_id', 'offer_expires_at', 'rejected_driver_ids',
                'pickup_barcode_required', 'pickup_barcode', 'pickup_barcode_verified',
                'promo_code', 'discount_amount',
            ]);
        });
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['pickup_barcode_enabled', 'driver_session_expires_at']);
        });
    }
};
