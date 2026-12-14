<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SupportTicket extends Model
{
    protected $fillable = [
        'ticket_code',
        'order_id',
        'customer_id',
        'driver_id',
        'service_label',
        'subject',
        'reporter_name',
        'status',
        'customer_confirmed_resolved',
    ];

    protected function casts(): array
    {
        return [
            'customer_confirmed_resolved' => 'boolean',
        ];
    }
}
