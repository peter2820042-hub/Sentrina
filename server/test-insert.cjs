const pg = require('pg');
const pool = new pg.Pool({user:'postgres', password:'PMVinta_28', host:'localhost', port:5432, database:'sentrina_db'});
pool.query('INSERT INTO violation_reports (lot_number, block, resident_name, violation_type, status) VALUES ($1, $2, $3, $4, $5) RETURNING *', ['1', '1', 'Unknown Resident', 'Other', 'pending'])
  .then(res => console.log('Inserted:', res.rows))
  .catch(err => console.error('Error:', err.message))
  .finally(() => pool.end());
