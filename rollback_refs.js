import pool from './server/config/db.js';

async function rollback() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Drop UNIQUE constraints
    console.log('Dropping unique constraints...');
    await client.query(`ALTER TABLE bills DROP CONSTRAINT IF EXISTS bills_bill_reference_key`);
    await client.query(`ALTER TABLE violations DROP CONSTRAINT IF EXISTS violations_reference_number_key`);
    await client.query(`ALTER TABLE violation_reports DROP CONSTRAINT IF EXISTS violation_reports_reference_number_key`);

    // Revert existing Bills to old format
    console.log('Reverting bills...');
    await client.query(`UPDATE bills SET bill_reference = 'B - ' || LPAD(id::text, 2, '0')`);

    // Revert existing Violations to old format
    console.log('Reverting violations...');
    await client.query(`UPDATE violations SET reference_number = 'V - ' || LPAD(id::text, 2, '0')`);

    // Revert existing Violation Reports to old format
    console.log('Reverting violation reports...');
    // Some of them were using timestamp, but let's fallback to VR - id
    await client.query(`UPDATE violation_reports SET reference_number = 'VR - ' || LPAD(id::text, 2, '0')`);

    await client.query('COMMIT');
    console.log('Rollback completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Rollback failed:', error);
  } finally {
    client.release();
    pool.end();
  }
}

rollback();
