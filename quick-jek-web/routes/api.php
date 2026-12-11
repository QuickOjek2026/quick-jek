<?php

use App\Http\Controllers\Api\QuickJekApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Auth
    Route::post('/auth/login', [QuickJekApiController::class, 'login']);
    Route::post('/auth/register', [QuickJekApiController::class, 'register']);
    Route::post('/auth/logout', [QuickJekApiController::class, 'logout']);
    Route::get('/auth/me', [QuickJekApiController::class, 'me']);
    Route::post('/auth/change-password', [QuickJekApiController::class, 'changePassword']);
    Route::post('/auth/biometric', [QuickJekApiController::class, 'toggleBiometric']);

    // Services & Tariffs
    Route::get('/services/tariffs', [QuickJekApiController::class, 'tariffs']);

    // Customer Wallet & Orders
    Route::post('/wallet/topup', [QuickJekApiController::class, 'topUpWallet']);
    Route::get('/orders', [QuickJekApiController::class, 'listOrders']);
    Route::post('/orders', [QuickJekApiController::class, 'createOrder']);
    Route::post('/orders/{id}/status', [QuickJekApiController::class, 'updateOrderStatus']);
    Route::post('/orders/{id}/cancel', [QuickJekApiController::class, 'cancelOrder']);

    // Driver Endpoints
    Route::get('/driver/incoming-orders', [QuickJekApiController::class, 'driverIncomingOrders']);
    Route::post('/driver/toggle-online', [QuickJekApiController::class, 'driverToggleOnline']);
    Route::post('/driver/orders/{id}/accept', [QuickJekApiController::class, 'driverAcceptOrder']);
    Route::post('/driver/payout', [QuickJekApiController::class, 'driverPayout']);
    Route::put('/driver/bank', [QuickJekApiController::class, 'driverUpdateBank']);
    Route::delete('/driver/account', [QuickJekApiController::class, 'driverCloseAccount']);
});
