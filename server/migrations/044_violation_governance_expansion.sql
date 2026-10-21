-- Migration: 044_violation_governance_expansion.sql
-- Implements Enterprise Violation, Penalty Matrix, Summon Notices, and Audit Logging

-- 1. Create violation_types table
CREATE TABLE IF NOT EXISTS violation_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  category VARCHAR(20) NOT NULL CHECK (category IN ('Minor', 'Major')),
  description TEXT,
  default_fine NUMERIC(10, 2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial standard violation types
INSERT INTO violation_types (name, category, description, default_fine)
VALUES
  ('Noise after hours', 'Minor', 'Disturbing neighborhood peace during quiet hours (10PM - 6AM)', 0.00),
  ('Pet Violation', 'Minor', 'Unleashed pets, failure to clean up animal waste, barking nuisance', 0.00),
  ('Waste Disposal', 'Minor', 'Improper garbage segregation or leaving trash bags outside designated pickup times', 0.00),
  ('Illegal Parking', 'Minor', 'Parking on sidewalk, blocking neighbor driveways or fire hydrant access', 0.00),
  ('Property Damage', 'Major', 'Direct physical destruction to HOA shared amenities, landscaping, or street fixtures', 5000.00),
  ('Unauthorized Construction', 'Major', 'Building, renovation, or structural modification without HOA architectural approval and permits', 5000.00),
  ('Physical Altercation / Harassment', 'Major', 'Endangering residents, physical fights, or violent conduct in common areas', 5000.00)
ON CONFLICT (name) DO UPDATE 
SET category = EXCLUDED.category,
    default_fine = EXCLUDED.default_fine;

-- 2. Expand violations table with governance columns
ALTER TABLE violations
  ADD COLUMN IF NOT EXISTS category VARCHAR(20) DEFAULT 'Minor',
  ADD COLUMN IF NOT EXISTS offense_count INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS appeal_deadline TIMESTAMP,
  ADD COLUMN IF NOT EXISTS appeal_reason TEXT,
  ADD COLUMN IF NOT EXISTS appeal_status VARCHAR(50),
  ADD COLUMN IF NOT EXISTS appeal_filed_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS appeal_reviewed_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS appeal_review_notes TEXT,
  ADD COLUMN IF NOT EXISTS appeal_reviewed_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS resolution_type VARCHAR(50),
  ADD COLUMN IF NOT EXISTS resolution_notes TEXT,
  ADD COLUMN IF NOT EXISTS promissory_note_reason TEXT,
  ADD COLUMN IF NOT EXISTS promissory_extended_due DATE,
  ADD COLUMN IF NOT EXISTS community_service_hours INTEGER,
  ADD COLUMN IF NOT EXISTS community_service_completed BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS final_summon_sent BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS final_summon_date TIMESTAMP;

-- 3. Create summon_notices table
CREATE TABLE IF NOT EXISTS summon_notices (
  id SERIAL PRIMARY KEY,
  summon_reference VARCHAR(50) UNIQUE NOT NULL,
  violation_id INTEGER REFERENCES violations(id) ON DELETE CASCADE,
  homeowner_id INTEGER REFERENCES homeowners(id) ON DELETE CASCADE,
  summon_type VARCHAR(50) NOT NULL DEFAULT 'HEARING', -- 'HEARING', 'MAJOR_OFFENSE', 'FINAL_SUMMON'
  hearing_date TIMESTAMP NOT NULL,
  location VARCHAR(255) DEFAULT 'HOA Administrative Office / Clubhouse Conference Hall',
  status VARCHAR(50) DEFAULT 'ACTIVE', -- 'ACTIVE', 'APPEARED', 'RESOLVED', 'DEFAULTED'
  notes TEXT,
  issued_by VARCHAR(100) DEFAULT 'HOA Board of Directors',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for summon lookups
CREATE INDEX IF NOT EXISTS idx_summon_notices_homeowner ON summon_notices(homeowner_id);
CREATE INDEX IF NOT EXISTS idx_summon_notices_status ON summon_notices(status);

-- 4. Create system_audit_logs table (in addition to or augmenting audit_logs)
CREATE TABLE IF NOT EXISTS system_audit_logs (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER,
  admin_name VARCHAR(150),
  role VARCHAR(50),
  action VARCHAR(100) NOT NULL,
  target_module VARCHAR(100) NOT NULL DEFAULT 'VIOLATIONS',
  target_id INTEGER,
  details JSONB,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_system_audit_logs_action ON system_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_system_audit_logs_module ON system_audit_logs(target_module);

