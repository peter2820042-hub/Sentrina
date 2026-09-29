import db from './server/config/db.js';

const p = await db.getPool();
const r = await p.query('SELECT id, lot_number, bill_type, amount, due_date, status FROM bills ORDER BY id DESC LIMIT 5');
console.log(JSON.stringify(r.rows, null, 2));