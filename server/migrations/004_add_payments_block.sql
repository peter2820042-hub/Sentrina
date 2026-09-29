-- 004: add block column to payments (lot_number is stored but block was never persisted;
-- it was only derived via JOIN at read time, so it appeared blank in the table).
ALTER TABLE payments ADD COLUMN IF NOT EXISTS block VARCHAR(50);
