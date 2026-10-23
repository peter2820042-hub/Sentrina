-- Migration 046: Module 1 Resident & Account Governance Upgrades
-- Adds proof of residency, property ownership type, and rejection reason to signed_accounts
-- Adds first-login password prompt flag and preserved census counters to homeowners

ALTER TABLE signed_accounts
  ADD COLUMN IF NOT EXISTS property_ownership_type VARCHAR(50) DEFAULT 'Homeowner',
  ADD COLUMN IF NOT EXISTS proof_document TEXT,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE homeowners
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS total_members INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS senior_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pwd_count INTEGER DEFAULT 0;

