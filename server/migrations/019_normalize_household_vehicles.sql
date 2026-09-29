-- 019: Normalize household_members and vehicles with lookup tables
-- Replaces VARCHAR columns with FK references, adds birthdate, soft delete

-- ===== LOOKUP TABLES =====

CREATE TABLE IF NOT EXISTS genders (
  id SMALLSERIAL PRIMARY KEY,
  code VARCHAR(10) UNIQUE NOT NULL,
  label VARCHAR(50) NOT NULL
);

INSERT INTO genders (code, label) VALUES
  ('M', 'Male'),
  ('F', 'Female'),
  ('O', 'Other')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS relations (
  id SMALLSERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  label VARCHAR(100) NOT NULL
);

INSERT INTO relations (code, label) VALUES
  ('SELF', 'Self'),
  ('SPOUSE', 'Spouse'),
  ('CHILD', 'Child'),
  ('PARENT', 'Parent'),
  ('SIBLING', 'Sibling'),
  ('GRANDCHILD', 'Grandchild'),
  ('GRANDPARENT', 'Grandparent'),
  ('OTHER', 'Other Relative'),
  ('NON_RELATIVE', 'Non-Relative')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS vehicle_types (
  id SMALLSERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  label VARCHAR(50) NOT NULL
);

INSERT INTO vehicle_types (code, label) VALUES
  ('CAR', 'Car'),
  ('MOTORCYCLE', 'Motorcycle'),
  ('TRUCK', 'Truck'),
  ('VAN', 'Van'),
  ('SUV', 'SUV'),
  ('BICYCLE', 'Bicycle'),
  ('OTHER', 'Other')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS vehicle_colors (
  id SMALLSERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  label VARCHAR(50) NOT NULL
);

INSERT INTO vehicle_colors (code, label) VALUES
  ('BLACK', 'Black'),
  ('WHITE', 'White'),
  ('GRAY', 'Gray'),
  ('SILVER', 'Silver'),
  ('RED', 'Red'),
  ('BLUE', 'Blue'),
  ('GREEN', 'Green'),
  ('YELLOW', 'Yellow'),
  ('BROWN', 'Brown'),
  ('ORANGE', 'Orange'),
  ('OTHER', 'Other')
ON CONFLICT (code) DO NOTHING;

-- ===== HOUSEHOLD MEMBERS: Add new columns =====

ALTER TABLE household_members
  ADD COLUMN IF NOT EXISTS gender_id SMALLINT REFERENCES genders(id),
  ADD COLUMN IF NOT EXISTS relation_id SMALLINT REFERENCES relations(id),
  ADD COLUMN IF NOT EXISTS birthdate DATE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Migrate existing gender values
UPDATE household_members hm
SET gender_id = g.id
FROM genders g
WHERE hm.gender ILIKE g.code OR hm.gender ILIKE g.label;

-- Migrate existing relation values
UPDATE household_members hm
SET relation_id = r.id
FROM relations r
WHERE hm.relation ILIKE r.code OR hm.relation ILIKE r.label;

-- Drop old VARCHAR columns
ALTER TABLE household_members
  DROP COLUMN IF EXISTS gender,
  DROP COLUMN IF EXISTS relation,
  DROP COLUMN IF EXISTS age;

-- ===== VEHICLES: Add new columns =====

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS type_id SMALLINT REFERENCES vehicle_types(id),
  ADD COLUMN IF NOT EXISTS color_id SMALLINT REFERENCES vehicle_colors(id),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Migrate existing type values
UPDATE vehicles v
SET type_id = vt.id
FROM vehicle_types vt
WHERE v.type ILIKE vt.code OR v.type ILIKE vt.label;

-- Migrate existing color values
UPDATE vehicles v
SET color_id = vc.id
FROM vehicle_colors vc
WHERE v.color ILIKE vc.code OR v.color ILIKE vc.label;

-- Drop old VARCHAR columns
ALTER TABLE vehicles
  DROP COLUMN IF EXISTS type,
  DROP COLUMN IF EXISTS color;

-- Add UNIQUE constraint on plate_number (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'uk_vehicles_plate_number'
      AND table_name = 'vehicles'
  ) THEN
    ALTER TABLE vehicles
      ADD CONSTRAINT uk_vehicles_plate_number UNIQUE (plate_number);
  END IF;
END $$;

-- ===== INDEXES FOR NEW FK COLUMNS =====

CREATE INDEX IF NOT EXISTS idx_household_members_gender ON household_members (gender_id);
CREATE INDEX IF NOT EXISTS idx_household_members_relation ON household_members (relation_id);
CREATE INDEX IF NOT EXISTS idx_household_members_deleted ON household_members (deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_vehicles_type ON vehicles (type_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_color ON vehicles (color_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_deleted ON vehicles (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles (plate_number);

-- ===== UPDATED_AT TRIGGERS (optional, if using trigger-based updated_at) =====
-- Note: Current schema uses DEFAULT CURRENT_TIMESTAMP on updated_at, which only sets on INSERT.
-- For automatic UPDATE timestamps, add triggers:
-- CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$
-- BEGIN NEW.updated_at = CURRENT_TIMESTAMP; RETURN NEW; END; $$ LANGUAGE plpgsql;
-- CREATE TRIGGER update_household_members_updated_at BEFORE UPDATE ON household_members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();