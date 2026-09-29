import { Client } from 'pg';

const client = new Client({
  user: 'postgres',
  host: 'localhost',
  database: 'sentrina_db',
  password: 'PMVinta_28',
  port: 5432
});

await client.connect();
const res = await client.query(
  "SELECT id, lot_number, bill_type, amount, status, due_date FROM bills WHERE bill_type = 'Monthly Dues' ORDER BY due_date DESC LIMIT 20"
);
console.log(res.rows);
await client.end();
