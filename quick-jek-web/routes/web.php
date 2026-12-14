<?php

use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AuthWebController;
use App\Http\Controllers\SuperAdminDashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (auth()->check()) {
        return auth()->user()->role === 'superadmin'
            ? redirect()->route('superadmin.dashboard')
            : redirect()->route('admin.dashboard');
    }
    return redirect()->route('login');
});

// Production Authentication (Admin & Super Admin only — no demo role switcher)
Route::get('/login', [AuthWebController::class, 'showAuth'])->name('login');
Route::post('/login', [AuthWebController::class, 'login'])->name('login.submit');
Route::post('/logout', [AuthWebController::class, 'logout'])->name('logout');

// Admin Operational Web Dashboard
Route::middleware('auth')->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::post('/drivers/{id}/verify', [AdminDashboardController::class, 'verifyDriver'])->name('drivers.verify');
    Route::post('/tariffs', [AdminDashboardController::class, 'updateTariffs'])->name('tariffs.update');
    Route::post('/tickets/{id}/resolve', [AdminDashboardController::class, 'resolveTicket'])->name('tickets.resolve');
    Route::post('/topups/{id}/approve', [AdminDashboardController::class, 'approveTopup'])->name('topups.approve');
    Route::post('/topups/{id}/reject', [AdminDashboardController::class, 'rejectTopup'])->name('topups.reject');
    Route::post('/topup-qr', [AdminDashboardController::class, 'updateTopupQr'])->name('topup.qr.update');
    Route::post('/settings/order-timeout', [AdminDashboardController::class, 'updateOrderTimeout'])->name('settings.timeout');
    Route::post('/settings/app-fee', [AdminDashboardController::class, 'updateAppFee'])->name('settings.appfee');
    Route::post('/settings/operational-rules', [AdminDashboardController::class, 'updateOperationalRules'])->name('settings.rules');
    Route::post('/tickets/{id}/chat', [AdminDashboardController::class, 'replyTicketChat'])->name('tickets.chat');
    Route::post('/users/{id}/toggle', [AdminDashboardController::class, 'toggleUserActive'])->name('users.toggle');
    Route::post('/users/{id}/reset-password', [AdminDashboardController::class, 'resetUserPassword'])->name('users.resetpwd');
    Route::post('/users/{id}/photos', [AdminDashboardController::class, 'updateDriverPhotos'])->name('users.photos');
    Route::post('/support-chat/{userId}/reply', [AdminDashboardController::class, 'replySupportChat'])->name('support.reply');
    Route::post('/map-points', [AdminDashboardController::class, 'storeMapPoint'])->name('mappoints.store');
    Route::delete('/map-points/{id}', [AdminDashboardController::class, 'deleteMapPoint'])->name('mappoints.delete');
});

// Super Admin Executive Web Dashboard
Route::middleware('auth')->prefix('superadmin')->name('superadmin.')->group(function () {
    Route::get('/', [SuperAdminDashboardController::class, 'index'])->name('dashboard');
    Route::post('/commissions', [SuperAdminDashboardController::class, 'updateCommissions'])->name('commissions.update');
    Route::post('/admins', [SuperAdminDashboardController::class, 'storeAdmin'])->name('admins.store');
    Route::post('/admins/{id}/toggle', [SuperAdminDashboardController::class, 'toggleAdmin'])->name('admins.toggle');
    Route::post('/promos', [SuperAdminDashboardController::class, 'storePromo'])->name('promos.store');
    Route::post('/promos/{id}/toggle', [SuperAdminDashboardController::class, 'togglePromo'])->name('promos.toggle');
    Route::delete('/promos/{id}', [SuperAdminDashboardController::class, 'deletePromo'])->name('promos.delete');
});
