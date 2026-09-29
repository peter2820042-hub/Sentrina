import pool from '../server/config/db.js';

async function migrate() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS expected_visitors (
        id SERIAL PRIMARY KEY,
        lot_number VARCHAR(50) NOT NULL,
        resident_name VARCHAR(150),
        visitor_name VARCHAR(150) NOT NULL,
        visitor_phone VARCHAR(50),
        expected_date DATE NOT NULL DEFAULT CURRENT_DATE,
        purpose VARCHAR(255),
        plate_number VARCHAR(50),
        status VARCHAR(50) DEFAULT 'expected',
        time_in TIMESTAMP,
        time_out TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Successfully created expected_visitors table');
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

migrate();
