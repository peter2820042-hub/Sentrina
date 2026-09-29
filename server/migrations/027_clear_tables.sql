-- 027: Clear all tables except admins and homeowners
-- WARNING: This truncates all data from every table except the admins and homeowners tables.
-- Run only when you intentionally want to wipe the database clean.

TRUNCATE TABLE
  signed_accounts,
  password_reset_tokens,
  guards,
  staffs,
  household_members,
  vehicles,
  genders,
  relations,
  vehicle_types,
  vehicle_colors,
  violations,
  payments,
  bills,
  notifications,
  emergency_alerts,
  expected_visitors,
  audit_logs,
  bill_generation_runs,
  violation_reports
RESTART IDENTITY CASCADE;
