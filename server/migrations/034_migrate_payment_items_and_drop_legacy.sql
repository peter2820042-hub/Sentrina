-- 034: migrate payment links from JSONB/CSV to payment_items, then drop legacy columns

BEGIN;

-- Migrate bill_ids (JSONB) to payment_items
INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied)
SELECT
  p.id,
  'bill',
  b.id,
  COALESCE(b.amount, 0)
FROM payments p
CROSS JOIN LATERAL jsonb_array_elements_text(
  CASE
    WHEN jsonb_typeof(to_jsonb(p)->'bill_ids') = 'array' THEN to_jsonb(p)->'bill_ids'
    ELSE '[]'::jsonb
  END
) AS bill_id_text
JOIN bills b ON b.id = CAST(bill_id_text AS INTEGER)
ON CONFLICT DO NOTHING;

-- Migrate violation_ids (JSONB) to payment_items
INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied)
SELECT
  p.id,
  'violation',
  v.id,
  COALESCE(v.penalty, 0)
FROM payments p
CROSS JOIN LATERAL jsonb_array_elements_text(
  CASE
    WHEN jsonb_typeof(to_jsonb(p)->'violation_ids') = 'array' THEN to_jsonb(p)->'violation_ids'
    ELSE '[]'::jsonb
  END
) AS viol_id_text
JOIN violations v ON v.id = CAST(viol_id_text AS INTEGER)
ON CONFLICT DO NOTHING;

-- Migrate bill_reference (CSV) for any remaining references not already in payment_items
-- Handles references like "B - 01", "V - 02"
INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied)
SELECT DISTINCT
  p.id,
  CASE WHEN ref LIKE 'V -%' THEN 'violation' ELSE 'bill' END,
  CASE WHEN ref LIKE 'V -%' THEN v.id ELSE b.id END,
  COALESCE(CASE WHEN ref LIKE 'V -%' THEN v.penalty ELSE b.amount END, 0)
FROM payments p
CROSS JOIN LATERAL regexp_split_to_table(COALESCE(to_jsonb(p)->>'bill_reference', ''), '\s*,\s*') AS ref
LEFT JOIN bills b ON b.bill_reference = ref
LEFT JOIN violations v ON v.reference_number = ref
WHERE ref <> ''
  AND (ref LIKE 'V -%' AND v.id IS NOT NULL OR ref NOT LIKE 'V -%' AND b.id IS NOT NULL)
  AND NOT EXISTS (
    SELECT 1 FROM payment_items pi
    WHERE pi.payment_id = p.id
      AND pi.item_type = CASE WHEN ref LIKE 'V -%' THEN 'violation' ELSE 'bill' END
      AND pi.item_id = CASE WHEN ref LIKE 'V -%' THEN v.id ELSE b.id END
  )
ON CONFLICT DO NOTHING;

-- Drop legacy columns
ALTER TABLE payments DROP COLUMN IF EXISTS bill_ids;
ALTER TABLE payments DROP COLUMN IF EXISTS violation_ids;
ALTER TABLE payments DROP COLUMN IF EXISTS bill_reference;

COMMIT;
