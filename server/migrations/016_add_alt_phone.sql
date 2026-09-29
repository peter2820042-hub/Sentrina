-- 016: add alt_phone to homeowners for the BlankPage personal info section
-- Supports the "Alternative Phone" field displayed in BlankPage.jsx

ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS alt_phone VARCHAR(20);
