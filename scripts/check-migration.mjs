import pool from './server/config/db.js';

async function checkMigration() {
  try {
    const result = await pool.query('SELECT name FROM schema_migrations WHERE name LIKE $1', ['%009%']);
    console.log('Migration 009 applied:', result.rows.length > 0 ? 'YES' : 'NO');
    if (result.rows.length > 0) {
      console.log('Rows:', result.rows);
    }

    const indexResult = await pool.query(`
      SELECT indexname FROM pg_indexes 
      WHERE tablename = 'notifications' AND indexname = 'notifications_user_event_unique'
    `);
    console.log('Unique index exists:', indexResult.rows.length > 0 ? 'YES' : 'NO');

    const notifCount = await pool.query(`
      SELECT COUNT(*) as count, user_id, type, related_id, related_type, title, message, created_at
      FROM notifications 
      WHERE type = 'new_bill'
      GROUP BY user_id, type, related_id, related_type, title, message, created_at
      HAVING COUNT(*) > 1
    `);
    console.log('Duplicate new_bill notifications:', notifCount.rows.length > 0 ? 'FOUND' : 'NONE');
    if (notifCount.rows.length > 0) {
      console.log('Duplicates:', notifCount.rows);
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkMigration();
