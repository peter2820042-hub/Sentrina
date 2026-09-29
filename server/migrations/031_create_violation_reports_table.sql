-- 031: Create violation_reports table for homeowner-submitted incident reports
-- Staff and admin can review, approve, or reject these reports before they become violations.

CREATE TABLE IF NOT EXISTS violation_reports (
  id SERIAL PRIMARY KEY,
  reference_number VARCHAR(50) UNIQUE,
  homeowner_id INTEGER,
  lot_number VARCHAR(50) NOT NULL,
  block VARCHAR(50) NOT NULL,
  resident_name VARCHAR(255) NOT NULL,
  violation_type VARCHAR(255) NOT NULL,
  description TEXT,
  incident_date DATE NOT NULL,
  image TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  review_notes TEXT,
  reviewed_by VARCHAR(255),
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_violation_reports_status ON violation_reports (status);
CREATE INDEX IF NOT EXISTS idx_violation_reports_lot_block ON violation_reports (lot_number, block);
CREATE INDEX IF NOT EXISTS idx_violation_reports_created_at ON violation_reports (created_at);
