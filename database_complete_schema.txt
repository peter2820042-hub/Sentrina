-- ==========================================================================
-- SENTRINA COMPLETE DATABASE SCHEMA DUMP / QUERY SCRIPT
-- Generated on: 2026-10-18T13:28:15.240Z
-- Total Tables: 16
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- --------------------------------------------------------------------------
-- Table: admins
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admins (
    id INTEGER NOT NULL DEFAULT nextval('admins_id_seq'::regclass),
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    position VARCHAR(100),
    profile_image TEXT,
    status VARCHAR(50) DEFAULT 'active'::character varying,
    last_login TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: audit_logs
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id INTEGER NOT NULL DEFAULT nextval('audit_logs_id_seq'::regclass),
    user_name VARCHAR(255),
    user_role VARCHAR(50),
    action VARCHAR(100),
    module VARCHAR(100),
    description TEXT,
    ip_address VARCHAR(50),
    profile_image TEXT,
    status VARCHAR(50) DEFAULT 'success'::character varying,
    timestamp TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: bills
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bills (
    id INTEGER NOT NULL DEFAULT nextval('bills_id_seq'::regclass),
    bill_type bill_type,
    bill_reference VARCHAR(100),
    billing_period VARCHAR(100),
    amount NUMERIC(10, 2) NOT NULL,
    date_issued DATE DEFAULT CURRENT_DATE,
    due_date DATE,
    status VARCHAR(50) DEFAULT 'pending'::character varying,
    date_paid DATE,
    payment_method VARCHAR(50),
    amount_paid NUMERIC(10, 2),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    homeowner_id INTEGER,
    generation_key VARCHAR(255),
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    cash_tendered NUMERIC(10, 2),
    change_amount NUMERIC(10, 2),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: emergency_alerts
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emergency_alerts (
    id INTEGER NOT NULL DEFAULT nextval('emergency_alerts_id_seq'::regclass),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(50) DEFAULT 'medium'::character varying,
    location VARCHAR(255),
    status VARCHAR(50) DEFAULT 'active'::character varying,
    user_id INTEGER,
    user_type VARCHAR(50) DEFAULT 'homeowner'::character varying,
    alerted_by VARCHAR(255),
    block VARCHAR(50),
    lot_number VARCHAR(50),
    acknowledged_at TIMESTAMP WITHOUT TIME ZONE,
    resolved_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: homeowners
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.homeowners (
    id INTEGER NOT NULL DEFAULT nextval('homeowners_id_seq'::regclass),
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    lot_number VARCHAR(50),
    block VARCHAR(50),
    phase VARCHAR(50),
    email VARCHAR(255),
    phone VARCHAR(50),
    profile_image TEXT,
    role VARCHAR(50) DEFAULT 'homeowner'::character varying,
    status VARCHAR(50) DEFAULT 'active'::character varying,
    date_registered DATE DEFAULT CURRENT_DATE,
    last_login TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    alt_phone VARCHAR(20),
    property_ownership_type VARCHAR(50),
    street VARCHAR(255),
    emergency_contact VARCHAR(255),
    emergency_relationship VARCHAR(100),
    emergency_phone VARCHAR(50),
    emergency_address TEXT,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: household_members
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.household_members (
    id INTEGER NOT NULL DEFAULT nextval('household_members_id_seq'::regclass),
    homeowner_id INTEGER NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    birthdate DATE,
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    is_pwd BOOLEAN DEFAULT false,
    contact VARCHAR(50),
    civil_status VARCHAR(50),
    occupation VARCHAR(100),
    gender VARCHAR(50),
    age INTEGER,
    relation VARCHAR(100),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: notifications
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id INTEGER NOT NULL DEFAULT nextval('notifications_id_seq'::regclass),
    user_id INTEGER,
    type VARCHAR(50),
    title VARCHAR(255),
    message TEXT,
    status VARCHAR(20) DEFAULT 'unread'::character varying,
    related_id INTEGER,
    related_type VARCHAR(50),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    user_type VARCHAR(50),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: password_reset_tokens
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    id INTEGER NOT NULL DEFAULT nextval('password_reset_tokens_id_seq'::regclass),
    user_id INTEGER NOT NULL,
    user_role VARCHAR(50) NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: payment_items
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_items (
    id INTEGER NOT NULL DEFAULT nextval('payment_items_id_seq'::regclass),
    payment_id INTEGER NOT NULL,
    item_type VARCHAR(20) NOT NULL,
    item_id INTEGER NOT NULL,
    amount_applied NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: payments
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
    id INTEGER NOT NULL DEFAULT nextval('payments_id_seq'::regclass),
    amount NUMERIC(10, 2) NOT NULL,
    payment_date DATE DEFAULT CURRENT_DATE,
    payment_method VARCHAR(50),
    status VARCHAR(50) DEFAULT 'pending'::character varying,
    payment_type VARCHAR(50),
    approved_date DATE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    paymongo_checkout_session_id VARCHAR(255),
    paymongo_payment_intent_id VARCHAR(255),
    paymongo_payment_id VARCHAR(255),
    paymongo_reference_number VARCHAR(255),
    paymongo_net_amount NUMERIC(12, 2),
    paymongo_fee_amount NUMERIC(12, 2),
    homeowner_id INTEGER,
    cash_tendered NUMERIC(12, 2),
    change_amount NUMERIC(10, 2),
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: schema_migrations
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schema_migrations (
    id INTEGER NOT NULL DEFAULT nextval('schema_migrations_id_seq'::regclass),
    name VARCHAR(255) NOT NULL,
    applied_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: signed_accounts
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.signed_accounts (
    id INTEGER NOT NULL DEFAULT nextval('signed_accounts_id_seq'::regclass),
    username VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    lot_number VARCHAR(50),
    block VARCHAR(50),
    email VARCHAR(255),
    phone VARCHAR(20),
    status VARCHAR(20) DEFAULT 'pending'::character varying,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: staffs
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staffs (
    id INTEGER NOT NULL DEFAULT nextval('staffs_id_seq'::regclass),
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    position VARCHAR(100),
    profile_image TEXT,
    status VARCHAR(50) DEFAULT 'active'::character varying,
    last_login TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: vehicles
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vehicles (
    id INTEGER NOT NULL DEFAULT nextval('vehicles_id_seq'::regclass),
    homeowner_id INTEGER NOT NULL,
    model VARCHAR(255),
    plate_number VARCHAR(50),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    make_model_color VARCHAR(255),
    cs_number VARCHAR(50),
    type VARCHAR(100),
    color VARCHAR(100),
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: violation_reports
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.violation_reports (
    id INTEGER NOT NULL DEFAULT nextval('violation_reports_id_seq'::regclass),
    reference_number VARCHAR(50),
    homeowner_id INTEGER,
    lot_number VARCHAR(50) NOT NULL,
    block VARCHAR(50) NOT NULL,
    resident_name VARCHAR(255) NOT NULL,
    violation_type VARCHAR(255) NOT NULL,
    description TEXT,
    incident_date DATE NOT NULL,
    image TEXT,
    status VARCHAR(20) DEFAULT 'pending'::character varying,
    review_notes TEXT,
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    PRIMARY KEY (id)
);

-- --------------------------------------------------------------------------
-- Table: violations
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.violations (
    id INTEGER NOT NULL DEFAULT nextval('violations_id_seq'::regclass),
    violation_type VARCHAR(100),
    description TEXT,
    date_issued DATE DEFAULT CURRENT_DATE,
    status VARCHAR(50) DEFAULT 'pending'::character varying,
    penalty NUMERIC(10, 2),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    due_date DATE,
    reference_number VARCHAR(50),
    homeowner_id INTEGER,
    deleted_at TIMESTAMP WITHOUT TIME ZONE,
    image TEXT,
    PRIMARY KEY (id)
);

-- ==========================================================================
-- FOREIGN KEY CONSTRAINTS
-- ==========================================================================
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_bills_homeowner') THEN
        ALTER TABLE public.bills ADD CONSTRAINT fk_bills_homeowner FOREIGN KEY (homeowner_id) REFERENCES public.homeowners (id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_household_members_homeowner') THEN
        ALTER TABLE public.household_members ADD CONSTRAINT fk_household_members_homeowner FOREIGN KEY (homeowner_id) REFERENCES public.homeowners (id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_items_payment_id_fkey') THEN
        ALTER TABLE public.payment_items ADD CONSTRAINT payment_items_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.payments (id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_payments_homeowner') THEN
        ALTER TABLE public.payments ADD CONSTRAINT fk_payments_homeowner FOREIGN KEY (homeowner_id) REFERENCES public.homeowners (id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_vehicles_homeowner') THEN
        ALTER TABLE public.vehicles ADD CONSTRAINT fk_vehicles_homeowner FOREIGN KEY (homeowner_id) REFERENCES public.homeowners (id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_violations_homeowner') THEN
        ALTER TABLE public.violations ADD CONSTRAINT fk_violations_homeowner FOREIGN KEY (homeowner_id) REFERENCES public.homeowners (id) ON DELETE CASCADE;
    END IF;
END $$;

-- ==========================================================================
-- INDEXES
-- ==========================================================================
CREATE UNIQUE INDEX IF NOT EXISTS admins_username_key ON public.admins USING btree (username);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs USING btree (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs USING btree ("timestamp");
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_name ON public.audit_logs USING btree (user_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_role ON public.audit_logs USING btree (user_role);
CREATE INDEX IF NOT EXISTS idx_bills_bill_reference ON public.bills USING btree (bill_reference);
CREATE INDEX IF NOT EXISTS idx_bills_date_issued ON public.bills USING btree (date_issued);
CREATE INDEX IF NOT EXISTS idx_bills_deleted_at ON public.bills USING btree (deleted_at);
CREATE INDEX IF NOT EXISTS idx_bills_due_date ON public.bills USING btree (due_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bills_generation_key ON public.bills USING btree (homeowner_id, generation_key) WHERE (generation_key IS NOT NULL);
CREATE INDEX IF NOT EXISTS idx_bills_homeowner_id ON public.bills USING btree (homeowner_id);
CREATE INDEX IF NOT EXISTS idx_bills_status ON public.bills USING btree (status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bills_unique_period ON public.bills USING btree (homeowner_id, bill_type, billing_period) WHERE (deleted_at IS NULL);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_created_at ON public.emergency_alerts USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_priority ON public.emergency_alerts USING btree (priority);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_status ON public.emergency_alerts USING btree (status);
CREATE UNIQUE INDEX IF NOT EXISTS homeowners_username_key ON public.homeowners USING btree (username);
CREATE INDEX IF NOT EXISTS idx_homeowners_block ON public.homeowners USING btree (block);
CREATE INDEX IF NOT EXISTS idx_homeowners_block_lot ON public.homeowners USING btree (block, lot_number);
CREATE INDEX IF NOT EXISTS idx_homeowners_email ON public.homeowners USING btree (email);
CREATE INDEX IF NOT EXISTS idx_homeowners_lot_number ON public.homeowners USING btree (lot_number);
CREATE INDEX IF NOT EXISTS idx_homeowners_phone ON public.homeowners USING btree (phone);
CREATE INDEX IF NOT EXISTS idx_homeowners_property_type ON public.homeowners USING btree (property_ownership_type);
CREATE INDEX IF NOT EXISTS idx_homeowners_status ON public.homeowners USING btree (status);
CREATE INDEX IF NOT EXISTS idx_homeowners_username ON public.homeowners USING btree (username);
CREATE INDEX IF NOT EXISTS idx_household_members_deleted ON public.household_members USING btree (deleted_at) WHERE (deleted_at IS NULL);
CREATE INDEX IF NOT EXISTS idx_household_members_homeowner ON public.household_members USING btree (homeowner_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications USING btree (status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_type ON public.notifications USING btree (user_type);
CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_event_unique ON public.notifications USING btree (user_id, type, related_id, related_type);
CREATE UNIQUE INDEX IF NOT EXISTS password_reset_tokens_token_key ON public.password_reset_tokens USING btree (token);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON public.password_reset_tokens USING btree (token);
CREATE INDEX IF NOT EXISTS idx_payment_items_item ON public.payment_items USING btree (item_type, item_id);
CREATE INDEX IF NOT EXISTS idx_payment_items_payment_id ON public.payment_items USING btree (payment_id);
CREATE INDEX IF NOT EXISTS idx_payments_homeowner_id ON public.payments USING btree (homeowner_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON public.payments USING btree (payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments USING btree (status);
CREATE UNIQUE INDEX IF NOT EXISTS schema_migrations_name_key ON public.schema_migrations USING btree (name);
CREATE INDEX IF NOT EXISTS idx_signed_accounts_block ON public.signed_accounts USING btree (block);
CREATE INDEX IF NOT EXISTS idx_signed_accounts_email ON public.signed_accounts USING btree (email);
CREATE INDEX IF NOT EXISTS idx_signed_accounts_lot_number ON public.signed_accounts USING btree (lot_number);
CREATE INDEX IF NOT EXISTS idx_signed_accounts_status ON public.signed_accounts USING btree (status);
CREATE UNIQUE INDEX IF NOT EXISTS signed_accounts_username_key ON public.signed_accounts USING btree (username);
CREATE INDEX IF NOT EXISTS idx_staffs_email ON public.staffs USING btree (email);
CREATE INDEX IF NOT EXISTS idx_staffs_phone ON public.staffs USING btree (phone);
CREATE INDEX IF NOT EXISTS idx_staffs_position ON public.staffs USING btree ("position");
CREATE INDEX IF NOT EXISTS idx_staffs_status ON public.staffs USING btree (status);
CREATE UNIQUE INDEX IF NOT EXISTS staffs_username_key ON public.staffs USING btree (username);
CREATE INDEX IF NOT EXISTS idx_vehicles_deleted ON public.vehicles USING btree (deleted_at) WHERE (deleted_at IS NULL);
CREATE INDEX IF NOT EXISTS idx_vehicles_homeowner ON public.vehicles USING btree (homeowner_id);
CREATE UNIQUE INDEX IF NOT EXISTS uk_vehicles_plate_number ON public.vehicles USING btree (plate_number);
CREATE INDEX IF NOT EXISTS idx_violation_reports_created_at ON public.violation_reports USING btree (created_at);
CREATE INDEX IF NOT EXISTS idx_violation_reports_lot_block ON public.violation_reports USING btree (lot_number, block);
CREATE INDEX IF NOT EXISTS idx_violation_reports_status ON public.violation_reports USING btree (status);
CREATE INDEX IF NOT EXISTS idx_violations_date_issued ON public.violations USING btree (date_issued);
CREATE INDEX IF NOT EXISTS idx_violations_deleted_at ON public.violations USING btree (deleted_at);
CREATE INDEX IF NOT EXISTS idx_violations_homeowner_id ON public.violations USING btree (homeowner_id);
CREATE INDEX IF NOT EXISTS idx_violations_status ON public.violations USING btree (status);


