-- 011: add user_type column to notifications for role-based filtering
-- Prevents ID collision between admin/staff/homeowner tables from showing wrong notifications
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_type VARCHAR(50);

-- Backfill: set user_type based on notification type
-- Admin/staff broadcast types
UPDATE notifications SET user_type = 'admin'
WHERE type IN ('new_violation', 'new_bill', 'violation_update', 'bill_update', 'violation_overdue', 'bill_overdue')
AND user_type IS NULL;

-- Homeowner types
UPDATE notifications SET user_type = 'homeowner'
WHERE type IN ('notice', 'violation', 'bill', 'payment_received', 'payment_rejected')
AND user_type IS NULL;

-- Default remaining to 'homeowner'
UPDATE notifications SET user_type = 'homeowner'
WHERE user_type IS NULL;

-- Add index for faster filtering
CREATE INDEX IF NOT EXISTS idx_notifications_user_type ON notifications (user_type);
