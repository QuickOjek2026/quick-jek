<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'nik')) {
                $table->string('nik', 32)->nullable();
            }
        });

        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'tip_amount')) {
                $table->unsignedInteger('tip_amount')->default(0);
                $table->timestamp('accepted_at')->nullable();
                $table->timestamp('driver_first_chat_at')->nullable();
                $table->string('cancel_reason', 255)->nullable();
                $table->boolean('chat_closed_by_customer')->default(false);
            }
        });

        Schema::table('support_tickets', function (Blueprint $table) {
            if (! Schema::hasColumn('support_tickets', 'order_id')) {
                $table->unsignedBigInteger('order_id')->nullable();
                $table->unsignedBigInteger('customer_id')->nullable();
                $table->unsignedBigInteger('driver_id')->nullable();
                $table->boolean('customer_confirmed_resolved')->default(false);
            }
        });
    }

    public function down(): void
    {
        // Non-destructive
    }
};
