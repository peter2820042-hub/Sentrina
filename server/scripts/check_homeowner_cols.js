import db from '../config/db.js';

async function run() {
  const h = await db.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'homeowners' ORDER BY ordinal_position");
  console.log('homeowners:', h.rows.map(r => r.column_name));
  process.exit(0);
}
run();

