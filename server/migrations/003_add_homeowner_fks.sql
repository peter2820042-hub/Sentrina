-- 003: add homeowner_id FK to transaction/system tables (replaces lot_number soft relation)
-- lot_number is unique per homeowner, and all existing rows have a matching homeowner
-- (verified: 0 orphans), so the backfill is safe.

ALTER TABLE violations ADD COLUMN IF NOT EXISTS homeowner_id INTEGER;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS homeowner_id INTEGER;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS homeowner_id INTEGER;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'violations' AND column_name = 'lot_number'
  ) THEN
    UPDATE violations
      SET homeowner_id = h.id
      FROM homeowners h
      WHERE violations.homeowner_id IS NULL AND h.lot_number = violations.lot_number;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bills' AND column_name = 'lot_number'
  ) THEN
    UPDATE bills
      SET homeowner_id = h.id
      FROM homeowners h
      WHERE bills.homeowner_id IS NULL AND h.lot_number = bills.lot_number;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'lot_number'
  ) THEN
    UPDATE payments
      SET homeowner_id = h.id
      FROM homeowners h
      WHERE payments.homeowner_id IS NULL AND h.lot_number = payments.lot_number;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_violations_homeowner'
  ) THEN
    ALTER TABLE violations
      ADD CONSTRAINT fk_violations_homeowner
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_bills_homeowner'
  ) THEN
    ALTER TABLE bills
      ADD CONSTRAINT fk_bills_homeowner
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_payments_homeowner'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT fk_payments_homeowner
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;
END $$;

