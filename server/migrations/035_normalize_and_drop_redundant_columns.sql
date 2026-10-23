-- 035: normalize bills, violations, payments by removing redundant denormalized columns
-- Keep homeowner_id as the single source of truth; join homeowners for resident details

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bills' AND column_name = 'lot_number'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bills' AND column_name = 'block'
  ) THEN
    EXECUTE 'UPDATE bills b SET homeowner_id = h.id FROM homeowners h WHERE (b.homeowner_id IS NULL OR b.homeowner_id = 0) AND h.lot_number = b.lot_number AND h.block = b.block';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'violations' AND column_name = 'lot_number'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'violations' AND column_name = 'block'
  ) THEN
    EXECUTE 'UPDATE violations v SET homeowner_id = h.id FROM homeowners h WHERE (v.homeowner_id IS NULL OR v.homeowner_id = 0) AND h.lot_number = v.lot_number AND h.block = v.block';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'lot_number'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'block'
  ) THEN
    EXECUTE 'UPDATE payments p SET homeowner_id = h.id FROM homeowners h WHERE (p.homeowner_id IS NULL OR p.homeowner_id = 0) AND h.lot_number = p.lot_number AND h.block = p.block';
  END IF;
END $$;

-- Drop redundant columns from bills
ALTER TABLE bills DROP COLUMN IF EXISTS lot_number;
ALTER TABLE bills DROP COLUMN IF EXISTS block;
ALTER TABLE bills DROP COLUMN IF EXISTS resident_name;

-- Drop redundant columns from violations
ALTER TABLE violations DROP COLUMN IF EXISTS lot_number;
ALTER TABLE violations DROP COLUMN IF EXISTS block;
ALTER TABLE violations DROP COLUMN IF EXISTS resident_name;

-- Drop redundant columns from payments
ALTER TABLE payments DROP COLUMN IF EXISTS lot_number;
ALTER TABLE payments DROP COLUMN IF EXISTS block;
ALTER TABLE payments DROP COLUMN IF EXISTS resident_name;

-- Ensure indexes on homeowner_id for join performance
CREATE INDEX IF NOT EXISTS idx_bills_homeowner_id ON bills (homeowner_id);
CREATE INDEX IF NOT EXISTS idx_violations_homeowner_id ON violations (homeowner_id);
CREATE INDEX IF NOT EXISTS idx_payments_homeowner_id ON payments (homeowner_id);

COMMIT;
