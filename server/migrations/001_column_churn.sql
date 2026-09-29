-- 001: consolidate previously runtime ALTERs (idempotent, safe to re-run)
-- These were originally executed on every server startup; now they run once
-- and are tracked in schema_migrations.

ALTER TABLE violations ADD COLUMN IF NOT EXISTS due_date DATE;
ALTER TABLE violations ADD COLUMN IF NOT EXISTS reference_number VARCHAR(50);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymongo_checkout_session_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymongo_payment_intent_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymongo_payment_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymongo_reference_number VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymongo_net_amount NUMERIC(12,2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymongo_fee_amount NUMERIC(12,2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS bill_ids JSONB;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS violation_ids JSONB;
