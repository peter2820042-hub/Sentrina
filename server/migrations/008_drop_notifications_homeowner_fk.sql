-- 008: drop notifications.user_id FK to homeowners so admin/staff can receive notifications
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_notifications_homeowner'
      AND table_name = 'notifications'
      AND table_schema = 'public'
  ) THEN
    ALTER TABLE notifications DROP CONSTRAINT fk_notifications_homeowner;
  END IF;
END $$;
