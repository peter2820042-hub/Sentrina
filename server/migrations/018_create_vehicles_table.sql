-- 018: create vehicles table for the BlankPage section
-- Stores registered vehicles for each homeowner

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

CREATE INDEX IF NOT EXISTS idx_vehicles_homeowner_018 ON vehicles (homeowner_id);

-- FK to homeowners (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_vehicles_homeowner_018'
  ) THEN
    ALTER TABLE vehicles
      ADD CONSTRAINT fk_vehicles_homeowner_018
      FOREIGN KEY (homeowner_id) REFERENCES homeowners(id) ON DELETE CASCADE;
  END IF;
END $$;
