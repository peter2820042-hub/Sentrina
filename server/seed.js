import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;
const pool = new Pool({
  user: 'postgres',
  password: 'PMVinta_28',
  database: 'sentrina_db',
  host: 'localhost',
  port: 5432
});

async function seed() {
  try {
    const adminPass = await bcrypt.hash('admin123', 10);
    await pool.query(
      'INSERT INTO admins (username, email, password, full_name, user_type) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
      ['admin', 'admin@example.com', adminPass, 'Super Admin', 'admin']
    );
    
    const hoPass = await bcrypt.hash('homeowner123', 10);
    await pool.query(
      'INSERT INTO homeowners (username, email, password, first_name, last_name, lot_number, block, phase, user_type) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING',
      ['homeowner', 'homeowner@example.com', hoPass, 'Juan', 'Dela Cruz', '1', '1', '1', 'homeowner']
    );
    
    console.log("Seeded default admin and homeowner");
  } catch (e) {
    console.error("Error:", e.message);
  } finally {
    pool.end();
  }
}
seed();
