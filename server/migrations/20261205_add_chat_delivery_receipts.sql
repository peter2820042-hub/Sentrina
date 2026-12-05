ALTER TABLE chat_messages
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP;

UPDATE chat_messages
SET delivered_at = created_at
WHERE delivered_at IS NULL;
