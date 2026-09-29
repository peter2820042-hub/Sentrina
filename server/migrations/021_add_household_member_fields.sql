-- 021: Add missing fields to household_members table
-- Adding is_pwd, contact, civil_status, occupation, block, lot fields

ALTER TABLE household_members ADD COLUMN IF NOT EXISTS is_pwd BOOLEAN DEFAULT FALSE;
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS contact VARCHAR(50);
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS civil_status VARCHAR(50);
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS occupation VARCHAR(100);
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS block VARCHAR(50);
ALTER TABLE household_members ADD COLUMN IF NOT EXISTS lot VARCHAR(50);

-- Add index for homeowner lookup
CREATE INDEX IF NOT EXISTS idx_household_members_homeowner ON household_members (homeowner_id);