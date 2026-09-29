import pool from '../server/config/db.js';
import bcrypt from 'bcrypt';

async function createAdmin() {
  const client = await pool.connect();
  try {
    const hashedPassword = await bcrypt.hash('user123', 10);
    const result = await client.query(
      `INSERT INTO admins (username, password_hash, email, phone, position, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, position`,
      ['admin', hashedPassword, null, null, 'Administrator', 'active']
    );
    console.log('Created admin:', result.rows[0]);
  } catch (err) {
    console.error('Failed to create admin:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

createAdmin();
