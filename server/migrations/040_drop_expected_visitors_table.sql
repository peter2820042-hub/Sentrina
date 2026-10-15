-- 040: Drop expected_visitors table
-- The visitor management feature was orphaned when the Guard role was removed.

BEGIN;
DROP TABLE IF EXISTS expected_visitors CASCADE;
COMMIT;
