import { Pool } from 'pg';
const pool = new Pool({ user: 'postgres', host: 'localhost', database: 'sentrina_db', password: 'PMVinta_28', port: 5432 });

async function main() {
  try {
    await pool.query('BEGIN');
    
    await pool.query(`
      ALTER TABLE bills DROP CONSTRAINT IF EXISTS bills_homeowner_id_fkey;
      ALTER TABLE bills DROP COLUMN IF EXISTS homeowner_id;
    `);
    
    await pool.query(`
      ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_homeowner_id_fkey;
      ALTER TABLE payments DROP COLUMN IF EXISTS homeowner_id;
    `);
    
    await pool.query(`
      ALTER TABLE violations DROP CONSTRAINT IF EXISTS violations_homeowner_id_fkey;
      ALTER TABLE violations DROP COLUMN IF EXISTS homeowner_id;
    `);
    
    await pool.query(`
      DROP TABLE IF EXISTS visitor_requests CASCADE;
      DROP TABLE IF EXISTS emergency_alerts CASCADE;
      DROP TABLE IF EXISTS security_personnel CASCADE;
    `);
    
    await pool.query(`
      ALTER TABLE homeowners ADD COLUMN IF NOT EXISTS email TEXT;
    `);
    
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS homeowners_email_key ON homeowners(email) WHERE email IS NOT NULL;
    `);

    await pool.query(`
      ALTER TABLE bills DROP COLUMN IF EXISTS violation_id;
      ALTER TABLE bills DROP COLUMN IF EXISTS related_type;
    `);

    await pool.query('COMMIT');
    console.log('Migration completed successfully');
  } catch (e) {
    await pool.query('ROLLBACK');
    console.error('Migration failed:', e);
  } finally {
    await pool.end();
  }
}

main();
