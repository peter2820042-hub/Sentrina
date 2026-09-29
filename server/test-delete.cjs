const fetch = require('node-fetch');

async function testDelete() {
  const loginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'password' })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;

  if (!token) {
    console.log('Login failed', loginData);
    return;
  }

  // 1. Create a report manually in DB
  const pg = require('pg');
  const pool = new pg.Pool({user:'postgres', password:'PMVinta_28', host:'localhost', port:5432, database:'sentrina_db'});
  const ins = await pool.query("INSERT INTO violation_reports (lot_number, block, resident_name, violation_type, incident_date, status) VALUES ('1', '1', 'Admin', 'Other', '2026-09-27', 'pending') RETURNING id");
  const reportId = ins.rows[0].id;
  
  console.log('Created report with ID:', reportId);

  // 2. Try to delete it via API
  const delRes = await fetch(`http://localhost:3001/api/violations/reports/${reportId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const delData = await delRes.json();
  console.log('Delete response:', delData);
  
  pool.end();
}

testDelete().catch(console.error);
