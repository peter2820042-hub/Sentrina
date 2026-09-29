-- 023: Add back VARCHAR columns for backward compatibility after 019 normalization
-- Migration 019 drops gender, relation, age from household_members and type, color from vehicles
-- This migration adds them back as regular columns for frontend/backend compatibility

-- Add back VARCHAR columns to household_members
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS gender VARCHAR(50);
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS age INTEGER;
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS relation VARCHAR(100);

-- Add back VARCHAR columns to vehicles
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS type VARCHAR(100);
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS color VARCHAR(100);

-- Populate VARCHAR columns from FK lookup tables (for existing data)
UPDATE household_members hm
SET gender = g.code
FROM genders g
WHERE hm.gender_id = g.id AND hm.gender IS NULL;

UPDATE household_members hm
SET relation = r.code
FROM relations r
WHERE hm.relation_id = r.id AND hm.relation IS NULL;

-- For age, calculate from birthdate if available
UPDATE household_members
SET age = EXTRACT(YEAR FROM AGE(CURRENT_DATE, birthdate))::int
WHERE birthdate IS NOT NULL AND age IS NULL;

UPDATE vehicles v
SET type = vt.code
FROM vehicle_types vt
WHERE v.type_id = vt.id AND v.type IS NULL;

UPDATE vehicles v
SET color = vc.code
FROM vehicle_colors vc
WHERE v.color_id = vc.id AND v.color IS NULL;