<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WalletTransaction extends Model
{
    protected $fillable = [
        'user_id',
        'user_name',
        'user_role',
        'type',
        'amount',
        'balance_after',
        'description',
        'order_id',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'balance_after' => 'integer',
        ];
    }

    public static function record(User $user, string $type, int $amount, string $description, ?int $orderId = null): self
    {
        return static::create([
            'user_id' => $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role,
            'type' => $type,
            'amount' => abs($amount),
            'balance_after' => (int) $user->wallet_balance,
            'description' => $description,
            'order_id' => $orderId,
        ]);
    }
}
