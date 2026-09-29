-- 030: bill generation run audit table

BEGIN;

CREATE TABLE IF NOT EXISTS bill_generation_runs (
  id SERIAL PRIMARY KEY,
  generation_key VARCHAR(255) UNIQUE NOT NULL,
  billing_period VARCHAR(100) NOT NULL,
  bill_type VARCHAR(100) NOT NULL,
  block_filter VARCHAR(50),
  amount NUMERIC(12,2) NOT NULL,
  due_date DATE NOT NULL,
  generated_count INTEGER NOT NULL DEFAULT 0,
  skipped_count INTEGER NOT NULL DEFAULT 0,
  skipped_lots JSONB,
  created_by VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bill_generation_runs_key
  ON bill_generation_runs (generation_key);
CREATE INDEX IF NOT EXISTS idx_bill_generation_runs_period
  ON bill_generation_runs (billing_period);

COMMIT;
