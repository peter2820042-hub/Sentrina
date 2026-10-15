-- 039: Drop unused lookup tables and orphaned FK columns
-- genders, relations, vehicle_types, vehicle_colors are no longer used.
-- The app uses VARCHAR columns directly on household_members / vehicles.

ALTER TABLE household_members DROP CONSTRAINT IF EXISTS household_members_gender_id_fkey;
ALTER TABLE household_members DROP CONSTRAINT IF EXISTS household_members_relation_id_fkey;
ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_type_id_fkey;
ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_color_id_fkey;

ALTER TABLE household_members DROP COLUMN IF EXISTS gender_id;
ALTER TABLE household_members DROP COLUMN IF EXISTS relation_id;
ALTER TABLE vehicles DROP COLUMN IF EXISTS type_id;
ALTER TABLE vehicles DROP COLUMN IF EXISTS color_id;

DROP TABLE IF EXISTS genders;
DROP TABLE IF EXISTS relations;
DROP TABLE IF EXISTS vehicle_types;
DROP TABLE IF EXISTS vehicle_colors;
