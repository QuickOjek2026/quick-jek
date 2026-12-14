<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('topup_requests', 'admin_note')) {
            Schema::table('topup_requests', function (Blueprint $table) {
                $table->string('admin_note', 255)->nullable()->after('status');
                $table->timestamp('processed_at')->nullable()->after('admin_note');
            });
        }

        if (! Schema::hasTable('app_settings')) {
            Schema::create('app_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key', 100)->unique();
                $table->longText('value')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('app_settings');
        if (Schema::hasColumn('topup_requests', 'admin_note')) {
            Schema::table('topup_requests', function (Blueprint $table) {
                $table->dropColumn(['admin_note', 'processed_at']);
            });
        }
    }
};
