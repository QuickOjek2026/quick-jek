<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'phone',
        'nik',
        'wallet_balance',
        'points',
        'biometric_enabled',
        'pickup_barcode_enabled',
        'region',
        'is_active',
        'api_token',
        'driver_session_expires_at',
        'vehicle_type',
        'vehicle_name',
        'plate_number',
        'is_online',
        'driver_status',
        'rating',
        'today_income',
        'today_trips',
        'bank_name',
        'bank_account_number',
        'bank_account_holder',
        'documents_summary',
        'driver_photo',
        'stnk_photo',
        'sim_photo',
        'ktp_photo',
        'password_reset_requested',
        'password_reset_requested_at',
        'current_lat',
        'current_lng',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'driver_session_expires_at' => 'datetime',
            'password' => 'hashed',
            'biometric_enabled' => 'boolean',
            'pickup_barcode_enabled' => 'boolean',
            'is_active' => 'boolean',
            'is_online' => 'boolean',
            'password_reset_requested' => 'boolean',
            'password_reset_requested_at' => 'datetime',
            'wallet_balance' => 'integer',
            'points' => 'integer',
            'today_income' => 'integer',
            'today_trips' => 'integer',
            'rating' => 'float',
            'current_lat' => 'float',
            'current_lng' => 'float',
        ];
    }
}
