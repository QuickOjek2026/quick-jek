<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ChatMessage extends Model
{
    protected $fillable = [
        'room_type',
        'order_id',
        'user_id',
        'sender_id',
        'sender_name',
        'sender_role',
        'message',
    ];
}
