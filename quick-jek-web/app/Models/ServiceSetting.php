<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceSetting extends Model
{
    protected $fillable = [
        'service_key',
        'name',
        'rate_per_km',
        'min_fare',
        'commission_percent',
        'gmv_monthly',
    ];
}
