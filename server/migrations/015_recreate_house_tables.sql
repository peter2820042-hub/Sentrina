-- 015: recreate household_members and vehicles tables
-- These were dropped in 014; restoring them for the homeowner profile form.

CREATE TABLE IF NOT EXISTS household_members (
  id SERIAL PRIMARY KEY,
  homeowner_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  gender VARCHAR(50),
  age INTEGER,
  relation VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_household_members_homeowner ON household_members (homeowner_id);

CREATE TABLE IF NOT EXISTS vehicles (
  id SERIAL PRIMARY KEY,
  homeowner_id INTEGER NOT NULL,
  model VARCHAR(255),
  type VARCHAR(100),
  color VARCHAR(100),
  plate_number VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vehicles_homeowner ON vehicles (homeowner_id);

-- Add FK constraints (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_household_members_homeowner'
  ) THEN
    ALTER TABLE household_members
      ADD CONSTRAINT fk_household_members_homeowner
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_vehicles_homeowner'
  ) THEN
    ALTER TABLE vehicles
      ADD CONSTRAINT fk_vehicles_homeowner
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;
END $$;