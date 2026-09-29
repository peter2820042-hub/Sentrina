-- 025: Add first_name, middle_name, last_name to user tables
-- Split full name into separate fields for better name handling

ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100);
ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);

ALTER TABLE admins ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE admins ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100);
ALTER TABLE admins ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);

ALTER TABLE staffs ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE staffs ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100);
ALTER TABLE staffs ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);

ALTER TABLE guards ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE guards ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100);
ALTER TABLE guards ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);