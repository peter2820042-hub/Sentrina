-- 010: drop full_name from admins and staffs
-- Admin and staff will use username as their display name
ALTER TABLE admins DROP COLUMN IF EXISTS full_name;
ALTER TABLE staffs DROP COLUMN IF EXISTS full_name;
