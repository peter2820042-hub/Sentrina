import pool from './server/config/db.js';

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Update existing Bills
    console.log('Updating bills...');
    await client.query(`UPDATE bills SET bill_reference = 'BIL-' || LPAD(id::text, 6, '0') WHERE bill_reference IS NULL OR bill_reference NOT LIKE 'BIL-%'`);
    
    // Add UNIQUE constraint to bills
    console.log('Adding unique constraint to bills...');
    await client.query(`ALTER TABLE bills DROP CONSTRAINT IF EXISTS bills_bill_reference_key`);
    await client.query(`ALTER TABLE bills ADD CONSTRAINT bills_bill_reference_key UNIQUE (bill_reference)`);

    // Update existing Violations
    console.log('Updating violations...');
    await client.query(`UPDATE violations SET reference_number = 'VIO-' || LPAD(id::text, 6, '0') WHERE reference_number IS NULL OR reference_number NOT LIKE 'VIO-%'`);
    
    // Add UNIQUE constraint to violations
    console.log('Adding unique constraint to violations...');
    await client.query(`ALTER TABLE violations DROP CONSTRAINT IF EXISTS violations_reference_number_key`);
    await client.query(`ALTER TABLE violations ADD CONSTRAINT violations_reference_number_key UNIQUE (reference_number)`);

    // Update existing Violation Reports
    console.log('Updating violation reports...');
    await client.query(`UPDATE violation_reports SET reference_number = 'VR-' || LPAD(id::text, 6, '0') WHERE reference_number IS NULL OR reference_number NOT LIKE 'VR-%'`);
    
    // Add UNIQUE constraint to violation reports
    console.log('Adding unique constraint to violation reports...');
    await client.query(`ALTER TABLE violation_reports DROP CONSTRAINT IF EXISTS violation_reports_reference_number_key`);
    await client.query(`ALTER TABLE violation_reports ADD CONSTRAINT violation_reports_reference_number_key UNIQUE (reference_number)`);

    await client.query('COMMIT');
    console.log('Migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
  } finally {
    client.release();
    pool.end();
  }
}

migrate();
