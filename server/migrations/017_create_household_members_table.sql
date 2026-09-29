-- 017: create household_members table for the BlankPage section
-- Stores household members (housemates) for each homeowner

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

CREATE INDEX IF NOT EXISTS idx_household_members_homeowner_017 ON household_members (homeowner_id);

-- FK to homeowners (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_household_members_homeowner_017'
  ) THEN
    ALTER TABLE household_members
      ADD CONSTRAINT fk_household_members_homeowner_017
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;
END $$;
