-- ==============================================================================
-- FluidLogix PostgreSQL Database Schema Migration Script
-- Compatible with Vercel Postgres, Neon PostgreSQL, Supabase, and AWS RDS
-- ==============================================================================

-- Drop tables if they exist (Clean Migration setup)
DROP TABLE IF EXISTS load_logs CASCADE;
DROP TABLE IF EXISTS billing CASCADE;
DROP TABLE IF EXISTS fleet CASCADE;
DROP TABLE IF EXISTS banks CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- ------------------------------------------------------------------------------
-- 1. ROLES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE roles (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    badge_color VARCHAR(100),
    user_count INTEGER DEFAULT 0,
    is_system_locked BOOLEAN DEFAULT FALSE,
    security_level VARCHAR(50) DEFAULT 'Standard',
    permissions JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 2. USERS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'Drivers', 'Owners', 'Companies'
    password VARCHAR(255),
    license_no VARCHAR(100),
    license_expiry_date DATE,
    assigned_vehicle VARCHAR(100),
    company VARCHAR(255),
    owner VARCHAR(255),
    verified VARCHAR(50) DEFAULT 'Verified', -- 'Verified', 'Pending', 'Rejected'
    status VARCHAR(50) DEFAULT 'Active',    -- 'Active', 'Inactive', 'Suspended'
    vehicles_count INTEGER DEFAULT 0,
    drivers_count INTEGER DEFAULT 0,
    date_registered DATE DEFAULT CURRENT_DATE,
    profile_image VARCHAR(512),
    address_proof VARCHAR(512),
    driving_license_doc VARCHAR(512),
    pan_card_doc VARCHAR(512),
    company_registration_doc VARCHAR(512),
    created_by VARCHAR(64),
    updated_by VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 3. BANKS TABLE (Owner Bank Accounts & Payout Escrow)
-- ------------------------------------------------------------------------------
CREATE TABLE banks (
    id VARCHAR(64) PRIMARY KEY,
    owner_name VARCHAR(255) NOT NULL,
    owner_phone VARCHAR(50) NOT NULL,
    pan_number VARCHAR(50) NOT NULL,
    assigned_tankers TEXT[],
    bank_name VARCHAR(255) NOT NULL,
    account_holder VARCHAR(255) NOT NULL,
    account_number VARCHAR(100) NOT NULL,
    masked_account_number VARCHAR(100),
    account_type VARCHAR(100) NOT NULL,
    ifsc_code VARCHAR(50) NOT NULL,
    branch_name VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    upi_id VARCHAR(100),
    verification_status VARCHAR(50) DEFAULT 'Verified',
    payout_status VARCHAR(100) DEFAULT 'Ready for Payout',
    is_primary_payout_account BOOLEAN DEFAULT FALSE,
    monthly_settlement_amt NUMERIC(12, 2) DEFAULT 0.00,
    monthly_settlement_display VARCHAR(50),
    total_settled_ytd NUMERIC(12, 2) DEFAULT 0.00,
    total_settled_ytd_display VARCHAR(50),
    tds_declaration_submitted BOOLEAN DEFAULT TRUE,
    created_date VARCHAR(50),
    created_by VARCHAR(64),
    updated_by VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 4. FLEET TABLE (Tanker Vehicles Registry)
-- ------------------------------------------------------------------------------
CREATE TABLE fleet (
    id VARCHAR(64) PRIMARY KEY,
    plate_no VARCHAR(50) UNIQUE NOT NULL,
    tanker_type VARCHAR(100) NOT NULL, -- 'Chemical Tanker', 'Hazmat Tanker', etc.
    capacity INTEGER NOT NULL,          -- In Litres
    capacity_display VARCHAR(50),
    owner VARCHAR(255) NOT NULL,
    driver VARCHAR(255) NOT NULL,
    company VARCHAR(255) NOT NULL,
    material VARCHAR(100) NOT NULL,     -- 'Chemical', 'Hazardous', etc.
    status VARCHAR(50) DEFAULT 'Active',-- 'Active', 'Transit', 'Maintenance', 'Idle'
    last_service_date DATE,
    current_location VARCHAR(255),
    registration_date DATE DEFAULT CURRENT_DATE,
    gps_status VARCHAR(50) DEFAULT 'Online',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 5. BILLING TABLE (Monthly Freight Invoices)
-- ------------------------------------------------------------------------------
CREATE TABLE billing (
    id VARCHAR(64) PRIMARY KEY,
    invoice_no VARCHAR(100) UNIQUE NOT NULL,
    vehicle VARCHAR(64) NOT NULL,
    plate_no VARCHAR(50) NOT NULL,
    owner VARCHAR(255) NOT NULL,
    month VARCHAR(50) NOT NULL,
    trips INTEGER DEFAULT 0,
    total_weight_kg NUMERIC(12, 2) DEFAULT 0.00,
    total_weight_display VARCHAR(50),
    local_trips INTEGER DEFAULT 0,
    non_local_trips INTEGER DEFAULT 0,
    local_amt NUMERIC(12, 2) DEFAULT 0.00,
    local_amt_display VARCHAR(50),
    non_local_amt NUMERIC(12, 2) DEFAULT 0.00,
    non_local_amt_display VARCHAR(50),
    total NUMERIC(12, 2) DEFAULT 0.00,
    total_display VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Generated', -- 'Paid', 'Pending', 'Generated'
    generated_date VARCHAR(50),
    due_date VARCHAR(50),
    paid_date VARCHAR(50),
    payment_method VARCHAR(100),
    transaction_ref VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 6. LOAD_LOGS TABLE (Dispatches & Decanting Records)
-- ------------------------------------------------------------------------------
CREATE TABLE load_logs (
    id VARCHAR(64) PRIMARY KEY,
    date VARCHAR(50) NOT NULL,
    vehicle VARCHAR(64) NOT NULL,
    driver VARCHAR(255) NOT NULL,
    driver_phone VARCHAR(50),
    company VARCHAR(255) NOT NULL,
    material VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    weight_kg NUMERIC(12, 2) NOT NULL,
    weight_display VARCHAR(50),
    from_location VARCHAR(255) NOT NULL,
    to_location VARCHAR(255) NOT NULL,
    route VARCHAR(512),
    type VARCHAR(50) NOT NULL, -- 'Local', 'Non-Local'
    load_time VARCHAR(50),
    unload_time VARCHAR(50),
    status VARCHAR(50) DEFAULT 'In Transit', -- 'Completed', 'In Transit', 'Pending', 'Cancelled'
    amount NUMERIC(12, 2) DEFAULT 0.00,
    seal_no VARCHAR(100),
    hazard_class VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for high-performance searching & filtering
CREATE INDEX idx_users_category ON users(category);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_fleet_status ON fleet(status);
CREATE INDEX idx_fleet_owner ON fleet(owner);
CREATE INDEX idx_billing_month ON billing(month);
CREATE INDEX idx_billing_status ON billing(status);
CREATE INDEX idx_load_logs_status ON load_logs(status);
CREATE INDEX idx_load_logs_category ON load_logs(category);
