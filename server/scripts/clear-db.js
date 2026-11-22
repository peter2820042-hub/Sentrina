import pool from '../config/db.js';

async function clearDb() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Clear all tables except admins
    await client.query(`
      TRUNCATE TABLE 
        household_members,
        payments,
        violations,
        bills,
        audit_logs,
        notifications,
        password_reset_tokens,
        signed_accounts,
        homeowners,
        staffs
      RESTART IDENTITY CASCADE
    `);
    
    await client.query('COMMIT');
    console.log('Database cleared (admins preserved)');
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('Error:', e);
  } finally {
    client.release();
    await pool.end();
  }
}

clearDb();