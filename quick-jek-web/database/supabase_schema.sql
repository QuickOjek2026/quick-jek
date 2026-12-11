-- Quick Jek — Supabase PostgreSQL Schema & Initial Seed
-- Compatible with Laravel 12 (quick-jek-web)

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(50) NOT NULL DEFAULT 'customer',
    phone VARCHAR(50),
    wallet_balance BIGINT NOT NULL DEFAULT 0,
    points INTEGER NOT NULL DEFAULT 0,
    biometric_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    region VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMP NULL,
    password VARCHAR(255) NOT NULL,
    remember_token VARCHAR(100),
    api_token VARCHAR(80) UNIQUE,
    vehicle_type VARCHAR(100),
    vehicle_name VARCHAR(100),
    plate_number VARCHAR(50),
    is_online BOOLEAN NOT NULL DEFAULT FALSE,
    driver_status VARCHAR(30) NOT NULL DEFAULT 'approved',
    rating NUMERIC(3,2) NOT NULL DEFAULT 4.95,
    today_income BIGINT NOT NULL DEFAULT 0,
    today_trips INTEGER NOT NULL DEFAULT 0,
    bank_name VARCHAR(50),
    bank_account_number VARCHAR(50),
    bank_account_holder VARCHAR(120),
    documents_summary VARCHAR(255),
    current_lat NUMERIC(10,7),
    current_lng NUMERIC(10,7),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS service_settings (
    id BIGSERIAL PRIMARY KEY,
    service_key VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    rate_per_km INTEGER NOT NULL,
    min_fare INTEGER NOT NULL,
    commission_percent SMALLINT NOT NULL DEFAULT 15,
    gmv_monthly BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,
    order_code VARCHAR(50) NOT NULL UNIQUE,
    service_type VARCHAR(50) NOT NULL,
    sub_type VARCHAR(50),
    customer_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    customer_name VARCHAR(120) NOT NULL,
    driver_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    driver_name VARCHAR(120),
    pickup_address VARCHAR(255) NOT NULL,
    dropoff_address VARCHAR(255) NOT NULL,
    pickup_lat NUMERIC(10,7) NOT NULL DEFAULT -6.2088000,
    pickup_lng NUMERIC(10,7) NOT NULL DEFAULT 106.8229000,
    dropoff_lat NUMERIC(10,7) NOT NULL DEFAULT -6.2241000,
    dropoff_lng NUMERIC(10,7) NOT NULL DEFAULT 106.8358000,
    distance_km NUMERIC(6,2) NOT NULL DEFAULT 4.20,
    fare INTEGER NOT NULL,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'QuickPay',
    item_note TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'searching',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS support_tickets (
    id BIGSERIAL PRIMARY KEY,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    service_label VARCHAR(100) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    reporter_name VARCHAR(120) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed 3 Core Services
INSERT INTO service_settings (service_key, name, rate_per_km, min_fare, commission_percent, gmv_monthly)
VALUES
    ('motor', 'Ojek Motor', 2500, 10000, 15, 2120000000),
    ('mobil', 'Ojek Mobil', 5000, 20000, 18, 1490000000),
    ('paket_makanan', 'Kirim Paket & Makanan', 3000, 12000, 20, 1210000000)
ON CONFLICT (service_key) DO NOTHING;

-- Seed Support Tickets
INSERT INTO support_tickets (ticket_code, service_label, subject, reporter_name, status)
VALUES
    ('TKT-104', 'Paket & Makanan', 'Restoran tutup saat driver tiba di lokasi', 'Dimas Anggara', 'open'),
    ('TKT-103', 'Ojek Motor', 'Barang tertinggal di motor mitra (jaket biru)', 'Nadia Kusuma', 'open'),
    ('TKT-102', 'Ojek Mobil', 'Penyesuaian biaya tol masuk ke tagihan QuickPay', 'Clara Wijaya', 'open')
ON CONFLICT (ticket_code) DO NOTHING;
