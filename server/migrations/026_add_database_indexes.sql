-- 026: Add database indexes for frequently queried columns
-- Improves performance for common queries across the application

-- Bills: frequently filtered by lot, block, status, and date
CREATE INDEX IF NOT EXISTS idx_bills_status ON bills (status);
CREATE INDEX IF NOT EXISTS idx_bills_date_issued ON bills (date_issued);
CREATE INDEX IF NOT EXISTS idx_bills_homeowner_id ON bills (homeowner_id);

-- Violations: frequently filtered by lot, block, status, and date
CREATE INDEX IF NOT EXISTS idx_violations_status ON violations (status);
CREATE INDEX IF NOT EXISTS idx_violations_date_issued ON violations (date_issued);
CREATE INDEX IF NOT EXISTS idx_violations_homeowner_id ON violations (homeowner_id);

-- Payments: frequently filtered by lot, status, and payment date
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments (payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_homeowner_id ON payments (homeowner_id);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bills' AND column_name = 'lot_number') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_bills_lot_block ON bills (lot_number, block)';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'violations' AND column_name = 'lot_number') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_violations_lot_block ON violations (lot_number, block)';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'lot_number') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_payments_lot ON payments (lot_number)';
  END IF;
END $$;

-- Homeowners: frequently searched by block and lot combination
CREATE INDEX IF NOT EXISTS idx_homeowners_block_lot ON homeowners (block, lot_number);
CREATE INDEX IF NOT EXISTS idx_homeowners_status ON homeowners (status);

-- Notifications: frequently queried by user and read status
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications (status);

-- Emergency alerts: frequently filtered by status and priority
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_status ON emergency_alerts (status);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_priority ON emergency_alerts (priority);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'expected_visitors') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_expected_visitors_lot ON expected_visitors (lot_number)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_expected_visitors_status ON expected_visitors (status)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_expected_visitors_expected_date ON expected_visitors (expected_date)';
  END IF;
END $$;

-- Audit logs: frequently filtered by user, action, and timestamp
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_name ON audit_logs (user_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs (timestamp);

-- Household members: frequently queried by homeowner
CREATE INDEX IF NOT EXISTS idx_household_members_homeowner_id ON household_members (homeowner_id);

-- Vehicles: frequently queried by homeowner
CREATE INDEX IF NOT EXISTS idx_vehicles_homeowner_id ON vehicles (homeowner_id);
