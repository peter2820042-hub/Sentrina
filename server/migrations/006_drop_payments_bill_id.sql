-- 006: drop legacy redundant bill_id column from payments
-- Bill linking is handled by bill_reference (CSV) and bill_ids (JSONB);
-- bill_id was a redundant single-bill pointer (also had its own FK to bills.id).
ALTER TABLE payments DROP COLUMN IF EXISTS bill_id;
