<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'order_code',
        'service_type',
        'sub_type',
        'customer_id',
        'customer_name',
        'driver_id',
        'offered_driver_id',
        'offer_expires_at',
        'rejected_driver_ids',
        'driver_name',
        'pickup_address',
        'dropoff_address',
        'pickup_lat',
        'pickup_lng',
        'dropoff_lat',
        'dropoff_lng',
        'distance_km',
        'fare',
        'payment_method',
        'promo_code',
        'discount_amount',
        'item_note',
        'location_note',
        'status',
        'pickup_barcode_required',
        'pickup_barcode',
        'pickup_barcode_verified',
        'driver_rating',
        'driver_review',
        'customer_rating',
        'customer_review',
        'app_fee',
        'tip_amount',
        'accepted_at',
        'driver_first_chat_at',
        'cancel_reason',
        'chat_closed_by_customer',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'pickup_lat' => 'float',
            'pickup_lng' => 'float',
            'dropoff_lat' => 'float',
            'dropoff_lng' => 'float',
            'distance_km' => 'float',
            'fare' => 'integer',
            'discount_amount' => 'integer',
            'offer_expires_at' => 'datetime',
            'rejected_driver_ids' => 'array',
            'pickup_barcode_required' => 'boolean',
            'pickup_barcode_verified' => 'boolean',
            'driver_rating' => 'integer',
            'customer_rating' => 'integer',
            'app_fee' => 'integer',
            'tip_amount' => 'integer',
            'accepted_at' => 'datetime',
            'driver_first_chat_at' => 'datetime',
            'chat_closed_by_customer' => 'boolean',
            'completed_at' => 'datetime',
        ];
    }

    public function getServiceLabelAttribute(): string
    {
        return match ($this->service_type) {
            'motor' => 'Ojek Motor',
            'mobil' => 'Ojek Mobil',
            'paket_makanan' => $this->sub_type ? "Paket & Makanan ({$this->sub_type})" : 'Paket & Makanan',
            default => ucfirst($this->service_type),
        };
    }

    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            'searching' => 'Mencari Driver',
            'accepted' => 'Menuju Jemput',
            'arrived_pickup' => 'Di Titik Jemput',
            'in_progress' => 'Diantar',
            'completed' => 'Selesai',
            'cancelled' => 'Dibatalkan',
            default => ucfirst($this->status),
        };
    }
}
