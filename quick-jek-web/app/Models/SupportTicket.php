<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SupportTicket extends Model
{
    protected $fillable = [
        'ticket_code',
        'service_label',
        'subject',
        'reporter_name',
        'status',
    ];
}
