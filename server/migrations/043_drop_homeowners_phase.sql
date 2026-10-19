-- 043_drop_homeowners_phase.sql
-- Drop phase column from homeowners table

BEGIN;

ALTER TABLE homeowners DROP COLUMN IF EXISTS phase;

COMMIT;

