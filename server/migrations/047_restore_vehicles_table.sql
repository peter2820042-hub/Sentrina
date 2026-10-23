-- 047: restore homeowner vehicle records removed by migration 043

BEGIN;

CREATE TABLE IF NOT EXISTS vehicles (
  id SERIAL PRIMARY KEY,
  homeowner_id INTEGER NOT NULL REFERENCES homeowners(id) ON DELETE CASCADE,
  model VARCHAR(255) NOT NULL,
  type VARCHAR(100) NOT NULL,
  color VARCHAR(100),
  plate_number VARCHAR(50),
  make_model_color VARCHAR(255),
  cs_number VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vehicles_homeowner_id ON vehicles (homeowner_id);

COMMIT;
