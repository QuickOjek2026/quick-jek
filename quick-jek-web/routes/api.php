<?php

use App\Http\Controllers\Api\QuickJekApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Auth
    Route::post('/auth/login', [QuickJekApiController::class, 'login']);
    Route::post('/auth/register', [QuickJekApiController::class, 'register']);
    Route::post('/auth/forgot-password', [QuickJekApiController::class, 'forgotPassword']);
    Route::post('/auth/logout', [QuickJekApiController::class, 'logout']);
    Route::get('/auth/me', [QuickJekApiController::class, 'me']);
    Route::post('/auth/change-password', [QuickJekApiController::class, 'changePassword']);
    Route::post('/auth/biometric', [QuickJekApiController::class, 'toggleBiometric']);
    Route::post('/auth/pickup-barcode', [QuickJekApiController::class, 'togglePickupBarcode']);

    // Services, Tariffs, Promos & Admin Map Points
    Route::get('/services/tariffs', [QuickJekApiController::class, 'tariffs']);
    Route::get('/promos', [QuickJekApiController::class, 'activePromos']);
    Route::get('/map-points', [QuickJekApiController::class, 'mapPoints']);

    // Customer Wallet, Top Up Requests & Orders
    Route::post('/wallet/topup', [QuickJekApiController::class, 'topUpWallet']);
    Route::get('/wallet/topup-qr', [QuickJekApiController::class, 'getTopupQr']);
    Route::get('/wallet/topup-requests', [QuickJekApiController::class, 'listTopupRequests']);
    Route::post('/wallet/topup-request', [QuickJekApiController::class, 'createTopupRequest']);
    Route::get('/wallet/transactions', [QuickJekApiController::class, 'walletTransactions']);

    // Admin Mobile App Endpoints
    Route::get('/admin/poll', [QuickJekApiController::class, 'adminPoll']);
    Route::get('/admin/overview', [QuickJekApiController::class, 'adminOverview']);
    Route::post('/admin/users/{id}/verify', [QuickJekApiController::class, 'adminVerifyUser']);
    Route::post('/admin/users/{id}/toggle-active', [QuickJekApiController::class, 'adminToggleUserActive']);
    Route::post('/admin/users/{id}/reset-password', [QuickJekApiController::class, 'adminResetUserPassword']);
    Route::post('/admin/users/{id}/photos', [QuickJekApiController::class, 'adminUpdateDriverPhotos']);
    Route::post('/admin/topups/{id}/approve', [QuickJekApiController::class, 'adminApproveTopup']);
    Route::post('/admin/topups/{id}/reject', [QuickJekApiController::class, 'adminRejectTopup']);
    Route::post('/admin/topup-qr', [QuickJekApiController::class, 'adminUpdateTopupQr']);
    Route::post('/admin/order-timeout', [QuickJekApiController::class, 'adminUpdateOrderTimeout']);
    Route::post('/admin/app-fee', [QuickJekApiController::class, 'adminUpdateAppFee']);
    Route::post('/admin/operational-rules', [QuickJekApiController::class, 'adminUpdateOperationalRules']);
    Route::post('/admin/support-chat/{userId}/reply', [QuickJekApiController::class, 'adminReplySupportChat']);
    Route::post('/admin/tickets/{ticketId}/chat', [QuickJekApiController::class, 'sendTicketChat']);
    Route::post('/admin/map-points', [QuickJekApiController::class, 'adminStoreMapPoint']);
    Route::delete('/admin/map-points/{id}', [QuickJekApiController::class, 'adminDeleteMapPoint']);

    // Live Chat (Order Penumpang <-> Driver, Pusat Bantuan <-> Admin & 3-Way Ticket Dispute Room)
    Route::get('/chat/order/{orderId}', [QuickJekApiController::class, 'getOrderChat']);
    Route::post('/chat/order/{orderId}', [QuickJekApiController::class, 'sendOrderChat']);
    Route::post('/chat/order/{orderId}/end', [QuickJekApiController::class, 'endOrderChat']);
    Route::get('/chat/support', [QuickJekApiController::class, 'getSupportChat']);
    Route::post('/chat/support', [QuickJekApiController::class, 'sendSupportChat']);
    Route::get('/tickets', [QuickJekApiController::class, 'listMyTickets']);
    Route::get('/chat/ticket/{ticketId}', [QuickJekApiController::class, 'getTicketChat']);
    Route::post('/chat/ticket/{ticketId}', [QuickJekApiController::class, 'sendTicketChat']);
    Route::post('/tickets/{ticketId}/confirm-resolved', [QuickJekApiController::class, 'confirmTicketResolved']);
    Route::get('/orders', [QuickJekApiController::class, 'listOrders']);
    Route::post('/orders', [QuickJekApiController::class, 'createOrder']);
    Route::get('/orders/{id}', [QuickJekApiController::class, 'showOrder']);
    Route::post('/orders/{id}/status', [QuickJekApiController::class, 'updateOrderStatus']);
    Route::post('/orders/{id}/verify-barcode', [QuickJekApiController::class, 'verifyPickupBarcode']);
    Route::post('/orders/{id}/cancel', [QuickJekApiController::class, 'cancelOrder']);
    Route::post('/orders/{id}/rate', [QuickJekApiController::class, 'rateOrder']);
    Route::post('/orders/{id}/tip', [QuickJekApiController::class, 'tipOrder']);
    Route::post('/orders/{id}/complain', [QuickJekApiController::class, 'complainOrder']);

    // Driver Endpoints
    Route::post('/driver/location', [QuickJekApiController::class, 'driverUpdateLocation']);
    Route::get('/driver/incoming-orders', [QuickJekApiController::class, 'driverIncomingOrders']);
    Route::post('/driver/toggle-online', [QuickJekApiController::class, 'driverToggleOnline']);
    Route::post('/driver/orders/{id}/accept', [QuickJekApiController::class, 'driverAcceptOrder']);
    Route::post('/driver/orders/{id}/reject', [QuickJekApiController::class, 'driverRejectOrder']);
    Route::post('/driver/orders/{id}/cancel-noshow', [QuickJekApiController::class, 'driverCancelNoShow']);
    Route::post('/driver/payout', [QuickJekApiController::class, 'driverPayout']);
    Route::put('/driver/bank', [QuickJekApiController::class, 'driverUpdateBank']);
    Route::delete('/driver/account', [QuickJekApiController::class, 'driverCloseAccount']);
});
