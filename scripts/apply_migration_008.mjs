import pg from 'pg';
const client = new pg.Client({
  user: 'postgres',
  host: 'localhost',
  database: 'sentrina_db',
  password: 'PMVinta_28',
  port: 5432
});
await client.connect();

try {
  await client.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_notifications_homeowner'
          AND table_name = 'notifications'
          AND table_schema = 'public'
      ) THEN
        ALTER TABLE notifications DROP CONSTRAINT fk_notifications_homeowner;
      END IF;
    END $$;
  `);
  console.log('Migration 008 applied successfully: fk_notifications_homeowner dropped');
} catch (e) {
  console.error('Migration 008 failed:', e.message);
}

await client.end();
