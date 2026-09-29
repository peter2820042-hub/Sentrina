-- 033: payment_items junction table (replaces JSONB/CSV linking)

BEGIN;

DROP TABLE IF EXISTS payment_items CASCADE;

CREATE TABLE payment_items (
  id SERIAL PRIMARY KEY,
  payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('bill', 'violation')),
  item_id INTEGER NOT NULL,
  amount_applied NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payment_items_payment_id ON payment_items (payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_items_item ON payment_items (item_type, item_id);

COMMIT;
