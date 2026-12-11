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
        'item_note',
        'status',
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
