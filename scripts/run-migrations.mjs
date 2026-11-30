import db from '../server/config/db.js';
import { runMigrations } from '../server/config/app-migrations.mjs';

let failed = false;

try {
  await runMigrations();
  console.log('Database migrations completed.');
} catch (error) {
  failed = true;
  console.error('Database migration failed:', error);
}

try {
  await db.end();
} catch (error) {
  failed = true;
  console.error('Failed to close database connection:', error);
}

if (failed) {
  process.exitCode = 1;
}
