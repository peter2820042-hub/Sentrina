import { Pool } from 'pg';
const pool = new Pool({ user: 'postgres', host: 'localhost', database: 'sentrina_db', password: 'PMVinta_28', port: 5432 });

async function main() {
  const result = await pool.query("SELECT name FROM schema_migrations ORDER BY name");
  console.log('Applied migrations:');
  result.rows.forEach(r => console.log(' ', r.name));
  await pool.end();
}

main().catch(e => { console.error(e); process.exit(1); });
