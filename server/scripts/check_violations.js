import db from '../config/db.js';

async function check() {
  try {
    const v = await db.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'violations' ORDER BY ordinal_position");
    console.log('VIOLATIONS:');
    console.table(v.rows);

    const vr = await db.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'violation_reports' ORDER BY ordinal_position");
    console.log('VIOLATION_REPORTS:');
    console.table(vr.rows);

    const al = await db.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'audit_logs' ORDER BY ordinal_position");
    console.log('AUDIT_LOGS:');
    console.table(al.rows);

    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

check();

