const { Client } = require('pg');

const client = new Client({
  user: 'postgres',
  host: 'localhost',
  database: 'sentrina_db',
  password: 'PMVinta_28',
  port: 5432
});

async function main() {
  await client.connect();
  const res = await client.query(
    "SELECT id, lot_number, bill_type, amount, status, due_date FROM bills WHERE bill_type = 'Monthly Dues' ORDER BY due_date DESC LIMIT 20"
  );
  console.log(res.rows);
  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
