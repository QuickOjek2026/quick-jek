<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('location_note', 255)->nullable()->after('item_note');
        });

        Schema::create('chat_messages', function (Blueprint $table) {
            $table->id();
            $table->string('room_type', 20)->default('order'); // order | support
            $table->unsignedBigInteger('order_id')->nullable()->index();
            $table->unsignedBigInteger('user_id')->nullable()->index(); // owner user for support room
            $table->unsignedBigInteger('sender_id')->nullable();
            $table->string('sender_name', 120);
            $table->string('sender_role', 30); // customer | driver | admin | superadmin
            $table->text('message');
            $table->timestamps();
        });

        Schema::create('topup_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('user_name', 120);
            $table->unsignedBigInteger('amount');
            $table->string('note', 255)->nullable();
            $table->longText('proof_image')->nullable(); // base64 data URI for serverless persistence
            $table->string('status', 20)->default('pending'); // pending | approved | rejected
            $table->timestamps();
        });

        Schema::create('map_points', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('category', 60)->default('Titik Poin');
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->string('description', 255)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('map_points');
        Schema::dropIfExists('topup_requests');
        Schema::dropIfExists('chat_messages');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('location_note');
        });
    }
};
