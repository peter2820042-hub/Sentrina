-- 017: ensure household_members and vehicles tables have correct schema + FK
-- Replaces/consolidates migration 015 with proper FK enforcement
-- Schema must match server/routes/household.js and BlankPage.jsx

-- ===== HOUSEHOLD MEMBERS =====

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
END $$;

-- Drop legacy columns if they exist (from pre-014 schema)
ALTER TABLE household_members DROP COLUMN IF EXISTS house_info_id;
ALTER TABLE household_members DROP COLUMN IF EXISTS contact;
ALTER TABLE household_members DROP COLUMN IF EXISTS civil_status;
ALTER TABLE household_members DROP COLUMN IF EXISTS occupation;
ALTER TABLE household_members DROP COLUMN IF EXISTS education_level;
ALTER TABLE household_members DROP COLUMN IF EXISTS religion;
ALTER TABLE household_members DROP COLUMN IF EXISTS is_pwd;
ALTER TABLE household_members DROP COLUMN IF EXISTS senior_pwd;

-- ===== VEHICLES =====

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

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_vehicles_homeowner'
  ) THEN
    ALTER TABLE vehicles
      ADD CONSTRAINT fk_vehicles_homeowner
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Drop legacy columns if they exist (from pre-014 schema)
ALTER TABLE vehicles DROP COLUMN IF EXISTS house_info_id;
ALTER TABLE vehicles DROP COLUMN IF EXISTS make_model_color;
ALTER TABLE vehicles DROP COLUMN IF EXISTS cs_number;
