-- ==============================================================================
-- SENTRINA POSTGRESQL MIGRATION 045: IMMUTABLE AUDIT LOGS OPTIMIZATION
-- Adds missing performance indexes and aligns column definitions for audit_logs
-- ==============================================================================

-- 1. Ensure Table Structure
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER,
  user_name VARCHAR(255) NOT NULL DEFAULT 'System',
  user_role VARCHAR(50) NOT NULL DEFAULT 'system',
  action VARCHAR(100) NOT NULL,
  module VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'success',
  description TEXT,
  ip_address VARCHAR(50) DEFAULT '127.0.0.1',
  profile_image TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Add columns if table already existed without them
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_id INTEGER;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- Backfill created_at if null
UPDATE audit_logs SET created_at = timestamp WHERE created_at IS NULL AND timestamp IS NOT NULL;

-- 3. Composite Performance Indexes for High-Frequency Filter & Read Operations
CREATE INDEX IF NOT EXISTS idx_audit_logs_role_module ON audit_logs (user_role, module);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at_desc ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp_desc ON audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_name ON audit_logs (user_name);

