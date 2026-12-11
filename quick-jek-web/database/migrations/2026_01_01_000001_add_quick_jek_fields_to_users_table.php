<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('customer')->after('email');
            $table->string('phone')->nullable()->after('role');
            $table->unsignedBigInteger('wallet_balance')->default(0)->after('phone');
            $table->unsignedInteger('points')->default(0)->after('wallet_balance');
            $table->boolean('biometric_enabled')->default(true)->after('points');
            $table->string('region')->nullable()->after('biometric_enabled');
            $table->boolean('is_active')->default(true)->after('region');
            $table->string('api_token', 80)->nullable()->unique()->after('remember_token');

            // Driver fields
            $table->string('vehicle_type')->nullable();
            $table->string('vehicle_name')->nullable();
            $table->string('plate_number')->nullable();
            $table->boolean('is_online')->default(false);
            $table->string('driver_status')->default('approved');
            $table->decimal('rating', 3, 2)->default(4.95);
            $table->unsignedBigInteger('today_income')->default(0);
            $table->unsignedInteger('today_trips')->default(0);
            $table->string('bank_name')->nullable();
            $table->string('bank_account_number')->nullable();
            $table->string('bank_account_holder')->nullable();
            $table->string('documents_summary')->nullable();
            $table->decimal('current_lat', 10, 7)->nullable();
            $table->decimal('current_lng', 10, 7)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'role', 'phone', 'wallet_balance', 'points', 'biometric_enabled',
                'region', 'is_active', 'api_token', 'vehicle_type', 'vehicle_name',
                'plate_number', 'is_online', 'driver_status', 'rating', 'today_income',
                'today_trips', 'bank_name', 'bank_account_number', 'bank_account_holder',
                'documents_summary', 'current_lat', 'current_lng',
            ]);
        });
    }
};
