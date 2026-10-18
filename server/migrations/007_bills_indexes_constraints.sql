-- 007: bills performance and data integrity improvements
-- Adds indexes for common queries and a unique constraint to prevent duplicate monthly dues

-- Fast lookups by bill_reference (used in payment webhook updates)
CREATE INDEX IF NOT EXISTS idx_bills_bill_reference
  ON bills (bill_reference);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bills' AND column_name = 'lot_number'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_bills_lot_status ON bills (lot_number, status)';
    EXECUTE 'CREATE UNIQUE INDEX IF NOT EXISTS uq_bills_lot_period_type ON bills (lot_number, billing_period, bill_type)';
  END IF;
END $$;

