-- 029: bill type enum, generation tracking, and reference trigger

BEGIN;

-- 1. Create enum type if it does not exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'bill_type') THEN
    CREATE TYPE bill_type AS ENUM (
      'Monthly Dues',
      'Water Bill',
      'Electricity Bill',
      'Maintenance Fee',
      'Security Fee',
      'Association Fee',
      'Other'
    );
  END IF;
END $$;

-- 2. Clear values not supported by the enum before converting the column.
UPDATE bills
SET bill_type = NULL
WHERE bill_type IS NULL
   OR bill_type::text = ''
   OR bill_type::text <> ALL (ARRAY[
    'Monthly Dues','Water Bill','Electricity Bill','Maintenance Fee',
    'Security Fee','Association Fee','Other'
  ]::text[]);

-- 3. Alter column to enum using a safe cast path
ALTER TABLE bills
  ALTER COLUMN bill_type TYPE bill_type
  USING (
    CASE 
      WHEN bill_type IS NULL OR bill_type::text = '' THEN NULL
      ELSE bill_type::text::bill_type
    END
  );

-- 4. Generation tracking key for idempotent batch generation
ALTER TABLE bills
  ADD COLUMN IF NOT EXISTS generation_key VARCHAR(255);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bills_generation_key
  ON bills (homeowner_id, generation_key)
  WHERE generation_key IS NOT NULL;

-- 5. Reference number trigger function
CREATE OR REPLACE FUNCTION set_bill_reference()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.bill_reference IS NULL OR NEW.bill_reference = '' THEN
    NEW.bill_reference := 'B - ' || LPAD(COALESCE(NEW.id::text, '0'), 2, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Create trigger on bills (AFTER INSERT so id exists)
DROP TRIGGER IF EXISTS trg_set_bill_reference ON bills;
CREATE TRIGGER trg_set_bill_reference
  BEFORE INSERT ON bills
  FOR EACH ROW
  EXECUTE FUNCTION set_bill_reference();

COMMIT;
