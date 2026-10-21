import db from '../config/db.js';
import fs from 'fs';
import path from 'path';

async function run() {
  try {
    const sql = fs.readFileSync(path.join(process.cwd(), 'server', 'migrations', '044_violation_governance_expansion.sql'), 'utf8');
    await db.query(sql);
    await db.query("INSERT INTO schema_migrations (name) VALUES ('044_violation_governance_expansion.sql') ON CONFLICT DO NOTHING");
    console.log('044_violation_governance_expansion.sql applied successfully!');
    process.exit(0);
  } catch (e) {
    console.error('Failed to run 044:', e);
    process.exit(1);
  }
}

run();

