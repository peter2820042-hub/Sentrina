-- Migration 040: Add penalty_amount to bills and credit_balance to homeowners
BEGIN;

-- 1. Add penalty_amount column to bills if not exists
ALTER TABLE bills 
ADD COLUMN IF NOT EXISTS penalty_amount NUMERIC(12, 2) DEFAULT 0.00;

-- 2. Add credit_balance column to homeowners if not exists
ALTER TABLE homeowners 
ADD COLUMN IF NOT EXISTS credit_balance NUMERIC(12, 2) DEFAULT 0.00;

-- 3. Update any null values to 0.00
UPDATE bills SET penalty_amount = 0.00 WHERE penalty_amount IS NULL;
UPDATE homeowners SET credit_balance = 0.00 WHERE credit_balance IS NULL;

COMMIT;

