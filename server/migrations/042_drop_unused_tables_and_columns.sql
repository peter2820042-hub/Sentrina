-- 042: drop unused legacy tables and redundant columns

BEGIN;

-- 1. Drop unused tables if they exist
DROP TABLE IF EXISTS guards CASCADE;
DROP TABLE IF EXISTS genders CASCADE;
DROP TABLE IF EXISTS relations CASCADE;
DROP TABLE IF EXISTS vehicle_types CASCADE;
DROP TABLE IF EXISTS vehicle_colors CASCADE;

-- 2. Drop redundant legacy columns from payments
ALTER TABLE payments DROP COLUMN IF EXISTS bill_ids;
ALTER TABLE payments DROP COLUMN IF EXISTS violation_ids;
ALTER TABLE payments DROP COLUMN IF EXISTS block;

-- 3. Drop unused foreign key and redundant columns from household_members
ALTER TABLE IF EXISTS household_members DROP COLUMN IF EXISTS gender_id;
ALTER TABLE IF EXISTS household_members DROP COLUMN IF EXISTS relation_id;
ALTER TABLE IF EXISTS household_members DROP COLUMN IF EXISTS block;
ALTER TABLE IF EXISTS household_members DROP COLUMN IF EXISTS lot;

-- 4. Drop unused foreign key columns from vehicles
ALTER TABLE IF EXISTS vehicles DROP COLUMN IF EXISTS type_id;
ALTER TABLE IF EXISTS vehicles DROP COLUMN IF EXISTS color_id;

-- 5. Drop unused middle_name from admins and staffs
ALTER TABLE IF EXISTS admins DROP COLUMN IF EXISTS middle_name;
ALTER TABLE IF EXISTS staffs DROP COLUMN IF EXISTS middle_name;

COMMIT;
