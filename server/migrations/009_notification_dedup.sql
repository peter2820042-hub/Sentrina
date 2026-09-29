-- 009: add unique index for notification deduplication
-- Prevents duplicate notifications for the same user/event combination
CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_event_unique
ON notifications (user_id, type, related_id, related_type)
WHERE related_id IS NOT NULL;
