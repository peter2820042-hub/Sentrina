import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { Pool } = pg;

const pool = new Pool({
  user: process.env.DATABASE_USER || 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  database: process.env.DATABASE_NAME || 'sentrina_db',
  password: process.env.DATABASE_PASSWORD,
  port: parseInt(process.env.DATABASE_PORT) || 5432,
});

async function clearData() {
  try {
    const keepTables = new Set(['admins', 'staffs', 'homeowners', 'schema_migrations']);

    const { rows } = await pool.query(`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public'
    `);

    const tablesToTruncate = rows
      .map((r) => r.tablename)
      .filter((t) => !keepTables.has(t));

    if (tablesToTruncate.length === 0) {
      console.log('No tables to clear.');
      return;
    }

    const sql = `TRUNCATE TABLE ${tablesToTruncate.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE;`;

    await pool.query(sql);
    console.log('Cleared tables:', tablesToTruncate.join(', '));
    console.log('Kept tables: admins, staffs, homeowners, schema_migrations');
  } catch (error) {
    console.error('Error clearing data:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

clearData();
