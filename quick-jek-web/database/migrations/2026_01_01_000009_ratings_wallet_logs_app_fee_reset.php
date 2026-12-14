<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'driver_rating')) {
                $table->unsignedTinyInteger('driver_rating')->nullable();
                $table->string('driver_review', 255)->nullable();
                $table->unsignedTinyInteger('customer_rating')->nullable();
                $table->string('customer_review', 255)->nullable();
                $table->unsignedInteger('app_fee')->default(0);
                $table->timestamp('completed_at')->nullable();
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'password_reset_requested')) {
                $table->boolean('password_reset_requested')->default(false);
                $table->timestamp('password_reset_requested_at')->nullable();
            }
        });

        if (! Schema::hasTable('wallet_transactions')) {
            Schema::create('wallet_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('user_name', 120);
                $table->string('user_role', 30);
                $table->string('type', 20); // credit | debit
                $table->unsignedBigInteger('amount');
                $table->bigInteger('balance_after')->default(0);
                $table->string('description', 255);
                $table->unsignedBigInteger('order_id')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('wallet_transactions');
    }
};
