const pool = require('./server/config/db.js').default;

const clearTables = async () => {
  const tables = [
    'bills',
    'violations',
    'payments',
    'payment_items',
    'emergency_alerts',
    'audit_logs',
    'expected_visitors',
    'household_members',
    'notifications',
    'bill_generation_runs',
    'violation_reports'
  ];

  try {
    for (const table of tables) {
      await pool.query(`TRUNCATE TABLE ${table} CASCADE`);
      console.log(`Cleared table: ${table}`);
    }
    
    // Check tables
    const bills = await pool.query('SELECT count(*) FROM bills');
    const runs = await pool.query('SELECT count(*) FROM bill_generation_runs');
    console.log(`Bills remaining: ${bills.rows[0].count}`);
    console.log(`Runs remaining: ${runs.rows[0].count}`);
    console.log('All transaction tables successfully cleared while keeping user accounts.');
    process.exit(0);
  } catch (error) {
    console.error('Error clearing tables:', error);
    process.exit(1);
  }
};

clearTables();
