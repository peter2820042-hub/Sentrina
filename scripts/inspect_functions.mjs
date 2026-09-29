import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'sentrina_db',
  password: 'PMVinta_28',
  port: 5432
});

async function main() {
  const result = await pool.query(`
    SELECT p.proname,
           pg_catalog.pg_get_function_identity_arguments(p.oid) AS args,
           pg_catalog.pg_get_function_result(p.oid) AS result
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
    ORDER BY p.proname
  `);
  console.log(JSON.stringify(result.rows, null, 2));

  const triggerResult = await pool.query(`
    SELECT tgname, tgrelid::regclass AS table_name, tgargs
    FROM pg_trigger
    WHERE NOT tgisinternal
      AND tgrelid IN (
        SELECT oid FROM pg_class WHERE relkind = 'r' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
      )
  `);
  console.log('\n=== TRIGGERS ===');
  console.log(JSON.stringify(triggerResult.rows, null, 2));

  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
