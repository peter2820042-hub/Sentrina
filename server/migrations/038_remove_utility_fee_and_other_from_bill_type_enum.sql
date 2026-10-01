-- 038: remove Utility Fee and Other from bill_type enum

BEGIN;

-- 1. Null out bills that still use the deprecated 'Other' value.
--    'Utility Fee' is not present in the current DB enum, so it is only handled here defensively.
UPDATE bills
SET bill_type = NULL
WHERE bill_type::text IN ('Other', 'Utility Fee');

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
  USING bill_type::text::bill_type_new;

-- 4. Drop the old enum and rename the new one.
DROP TYPE bill_type;
ALTER TYPE bill_type_new RENAME TO bill_type;

COMMIT;
