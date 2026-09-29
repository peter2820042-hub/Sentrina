-- 007: bills performance and data integrity improvements
-- Adds indexes for common queries and a unique constraint to prevent duplicate monthly dues

-- Fast lookups by lot + status (used heavily in homeowner unpaid bills)
CREATE INDEX IF NOT EXISTS idx_bills_lot_status
  ON bills (lot_number, status);

-- Fast lookups by bill_reference (used in payment webhook updates)
CREATE INDEX IF NOT EXISTS idx_bills_bill_reference
  ON bills (bill_reference);

-- Prevent duplicate monthly dues for same lot + period + type
CREATE UNIQUE INDEX IF NOT EXISTS uq_bills_lot_period_type
  ON bills (lot_number, billing_period, bill_type);
