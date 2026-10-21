-- Migration 039: Remove 'Water Bill' and 'Electricity Bill' from bill_type enum
BEGIN;

-- 1. If any bills currently have 'Water Bill' or 'Electricity Bill', remap them to NULL or 'Monthly Dues'
UPDATE bills
SET bill_type = NULL
WHERE bill_type::text IN ('Water Bill', 'Electricity Bill', 'Water', 'Electricity');

-- 2. Create the clean replacement enum with only subdivision HOA assessment types
CREATE TYPE bill_type_clean AS ENUM (
  'Monthly Dues',
  'Maintenance Fee',
  'Security Fee',
  'Association Fee'
);

-- 3. Switch the column to the clean enum
ALTER TABLE bills
  ALTER COLUMN bill_type TYPE bill_type_clean
  USING (
    CASE 
      WHEN bill_type::text IN ('Monthly Dues', 'Maintenance Fee', 'Security Fee', 'Association Fee') 
        THEN bill_type::text::bill_type_clean
      ELSE NULL
    END
  );

-- 4. Replace old enum type
DROP TYPE bill_type;
ALTER TYPE bill_type_clean RENAME TO bill_type;

COMMIT;
