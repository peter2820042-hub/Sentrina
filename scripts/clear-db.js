import pool from '../server/config/db.js';

const quoteIdentifier = (identifier) => `"${identifier.replaceAll('"', '""')}"`;

async function clearTables() {
  const client = await pool.connect();
  const preservedTables = ['admins', 'homeowners', 'schema_migrations'];

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_type = 'BASE TABLE'
         AND table_name <> ALL($1)
       ORDER BY table_name`,
      [preservedTables]
    );

    const tablesToClear = result.rows.map((row) => row.table_name);

    if (tablesToClear.length > 0) {
      const quotedTables = tablesToClear.map(quoteIdentifier).join(', ');
      await client.query(`TRUNCATE TABLE ${quotedTables} RESTART IDENTITY CASCADE`);
    }

    await client.query('COMMIT');

    console.log(`Cleared ${tablesToClear.length} tables.`);
    console.log('Preserved data tables: admins, homeowners');
    console.log('Preserved migration metadata: schema_migrations');

    const tableResult = await client.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
    );

    console.log('\nRemaining rows:');
    for (const row of tableResult.rows) {
      const countResult = await client.query(
        `SELECT COUNT(*) AS count FROM ${quoteIdentifier(row.table_name)}`,
      );
      console.log(`  ${row.table_name}: ${countResult.rows[0].count}`);
    }
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Database cleanup failed:', error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    const exitCode = process.exitCode || 0;
    pool.end().catch(() => {});
    process.exit(exitCode);
  }
}

clearTables();
