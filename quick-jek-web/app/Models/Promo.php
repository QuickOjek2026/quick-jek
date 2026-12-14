<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Promo extends Model
{
    protected $fillable = [
        'code',
        'title',
        'description',
        'discount_percent',
        'max_discount',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'discount_percent' => 'integer',
            'max_discount' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
