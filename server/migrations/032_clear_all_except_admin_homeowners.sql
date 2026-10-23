-- 032: Clear existing operational tables except admins and homeowners.
-- WARNING: This truncates data from every listed table that exists.

DO $$
DECLARE
  tables_to_truncate TEXT;
BEGIN
  SELECT string_agg(format('%I.%I', schemaname, tablename), ', ')
  INTO tables_to_truncate
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename = ANY(ARRAY[
      'signed_accounts',
      'password_reset_tokens',
      'staffs',
      'household_members',
      'vehicles',
      'violations',
      'payments',
      'bills',
      'notifications',
      'expected_visitors',
      'audit_logs',
      'violation_reports'
    ]);

  IF tables_to_truncate IS NOT NULL THEN
    EXECUTE 'TRUNCATE TABLE ' || tables_to_truncate || ' RESTART IDENTITY CASCADE';
  END IF;
END $$;
