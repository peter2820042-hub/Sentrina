-- 002: remove dead columns (never populated by any code path)
-- bills.violation_id / bills.related_type were intended to link violation->bill
-- but that flow was never implemented; they are always NULL.

ALTER TABLE bills DROP COLUMN IF EXISTS violation_id;
ALTER TABLE bills DROP COLUMN IF EXISTS related_type;
