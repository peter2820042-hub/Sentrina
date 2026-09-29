import pool from '../server/config/db.js';

async function check() {
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT id, username, position, status FROM admins WHERE username = $1', ['admin']);
    console.log('Admins found:', result.rows);
  } catch (err) {
    console.error('Query failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

check();
