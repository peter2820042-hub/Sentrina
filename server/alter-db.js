import { config } from 'dotenv';
config({ path: '../.env' });
import pool from './config/db.js';

async function alterDb() {
  try {
    await pool.query('ALTER TABLE payments ADD COLUMN IF NOT EXISTS cash_tendered DECIMAL(10,2)');
    await pool.query('ALTER TABLE payments ADD COLUMN IF NOT EXISTS change_amount DECIMAL(10,2)');
    await pool.query('ALTER TABLE bills ADD COLUMN IF NOT EXISTS cash_tendered DECIMAL(10,2)');
    await pool.query('ALTER TABLE bills ADD COLUMN IF NOT EXISTS change_amount DECIMAL(10,2)');
    console.log('Altered successfully');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    pool.end();
  }
}
alterDb();
