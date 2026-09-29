const pg = require('pg');
const pool = new pg.Pool({user:'postgres', password:'PMVinta_28', host:'localhost', port:5432, database:'sentrina_db'});
pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name")
  .then(res => {
    console.log(res.rows.map(r => r.table_name).join('\n'));
    pool.end();
  })
  .catch(console.error);
