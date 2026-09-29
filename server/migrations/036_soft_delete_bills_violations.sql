-- 036: soft delete support for bills and violations

BEGIN;

ALTER TABLE bills ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
ALTER TABLE violations ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_bills_deleted_at ON bills (deleted_at);
CREATE INDEX IF NOT EXISTS idx_violations_deleted_at ON violations (deleted_at);

COMMIT;
