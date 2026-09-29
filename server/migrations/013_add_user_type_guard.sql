-- 013: add user_type column and support for guard notifications
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_type VARCHAR(50);

CREATE INDEX IF NOT EXISTS idx_notifications_user_type ON notifications (user_type);
