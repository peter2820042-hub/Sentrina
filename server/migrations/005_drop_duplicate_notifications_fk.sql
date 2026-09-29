-- 005: remove duplicate FK on notifications.user_id
-- Two identical FKs existed: fk_notifications_homeowner (added in 003) and
-- notifications_user_id_fkey (pre-existing auto-named). Drop the duplicate.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'notifications_user_id_fkey'
      AND table_name = 'notifications'
      AND table_schema = 'public'
  ) THEN
    ALTER TABLE notifications DROP CONSTRAINT notifications_user_id_fkey;
  END IF;
END $$;
