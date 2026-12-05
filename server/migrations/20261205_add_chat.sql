CREATE TABLE IF NOT EXISTS chat_threads (
  id SERIAL PRIMARY KEY,
  homeowner_id INTEGER NOT NULL UNIQUE REFERENCES homeowners(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  thread_id INTEGER NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL,
  sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('homeowner', 'admin', 'staff')),
  body TEXT NOT NULL CHECK (btrim(body) <> ''),
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_thread_created
  ON chat_messages(thread_id, created_at DESC);

