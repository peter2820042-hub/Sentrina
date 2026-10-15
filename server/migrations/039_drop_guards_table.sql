-- 039: Drop guards table completely
-- The Guard role has been removed from the system.

BEGIN;
DROP TABLE IF EXISTS guards CASCADE;
COMMIT;
