import pool from '../server/config/db.js';

async function clearAdminStaff() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`TRUNCATE TABLE admins, staffs RESTART IDENTITY`);
    await client.query('COMMIT');
    console.log('Truncated tables: admins, staffs');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Failed to clear admin/staff data:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

clearAdminStaff();
