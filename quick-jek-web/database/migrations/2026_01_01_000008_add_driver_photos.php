<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'driver_photo')) {
                $table->longText('driver_photo')->nullable();
            }
            if (! Schema::hasColumn('users', 'stnk_photo')) {
                $table->longText('stnk_photo')->nullable();
            }
            if (! Schema::hasColumn('users', 'sim_photo')) {
                $table->longText('sim_photo')->nullable();
            }
            if (! Schema::hasColumn('users', 'ktp_photo')) {
                $table->longText('ktp_photo')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['driver_photo', 'stnk_photo', 'sim_photo', 'ktp_photo']);
        });
    }
};
