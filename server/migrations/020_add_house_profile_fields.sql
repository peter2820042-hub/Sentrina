-- 020: Add house profile fields to homeowners table
-- Adding property ownership type, street, and emergency contact fields

ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS property_ownership_type VARCHAR(50);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS street VARCHAR(255);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS emergency_contact VARCHAR(255);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS emergency_relationship VARCHAR(100);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS emergency_phone VARCHAR(50);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS emergency_address TEXT;

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_homeowners_property_type ON homeowners (property_ownership_type);