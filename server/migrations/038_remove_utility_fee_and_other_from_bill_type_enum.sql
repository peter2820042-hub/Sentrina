-- 038: remove Utility Fee and Other from bill_type enum

BEGIN;

-- 1. Null out bills that still use the deprecated 'Other' value, empty strings, or invalid values.
UPDATE bills
SET bill_type = NULL
WHERE bill_type IS NULL 
   OR bill_type::text = ''
   OR bill_type::text NOT IN (
     'Monthly Dues',
     'Water Bill',
     'Electricity Bill',
     'Maintenance Fee',
     'Security Fee',
     'Association Fee'
   );

-- 2. Create a replacement enum without the deprecated values.
CREATE TYPE bill_type_new AS ENUM (
  'Monthly Dues',
  'Water Bill',
  'Electricity Bill',
  'Maintenance Fee',
  'Security Fee',
  'Association Fee'
);

-- 3. Switch the column to the new enum type.
ALTER TABLE bills
  ALTER COLUMN bill_type TYPE bill_type_new
  USING (
    CASE 
      WHEN bill_type IS NULL OR bill_type::text = '' THEN NULL
      WHEN bill_type::text IN ('Monthly Dues','Water Bill','Electricity Bill','Maintenance Fee','Security Fee','Association Fee') 
        THEN bill_type::text::bill_type_new
      ELSE NULL
    END
  );

-- 4. Drop the old enum and rename the new one.
DROP TYPE bill_type;
ALTER TYPE bill_type_new RENAME TO bill_type;

COMMIT;
