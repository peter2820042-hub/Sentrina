-- 022: Add missing fields to vehicles table
-- Adding make_model_color, cs_number fields

ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS make_model_color VARCHAR(255);
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS cs_number VARCHAR(50);

-- Add index for homeowner lookup
CREATE INDEX IF NOT EXISTS idx_vehicles_homeowner ON vehicles (homeowner_id);