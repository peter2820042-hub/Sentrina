import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

/**
 * Runs all *.sql files in server/migrations/ in alphabetical order, exactly once.
 * Applied files are tracked in schema_migrations so they never re-run.
 * This is the single, reviewed place for schema changes — do NOT add
 * `ALTER TABLE ... ADD COLUMN` to server startup anymore.
 */
export async function runMigrationFiles() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const { rowCount } = await db.query(
      'SELECT 1 FROM schema_migrations WHERE name = $1',
      [file]
    );
    if (rowCount > 0) {
      continue;
    }

    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');

    // Strip comments, then split on ';' while ignoring ';' inside $-quotes ($$ ... $$)
    const cleaned = sql
      .replace(/\/\*[\s\S]*?\*\//g, '') // strip block comments
      .replace(/--[^\n]*/g, ''); // strip line comments

    const statements = [];
    let cur = '';
    let dq = null; // current dollar-quote tag, or null
    let i = 0;
    while (i < cleaned.length) {
      if (dq) {
        if (cleaned.startsWith(dq, i)) {
          cur += dq;
          i += dq.length;
          dq = null;
        } else {
          cur += cleaned[i++];
        }
      } else {
        const m = cleaned.slice(i).match(/^\$\w*\$/);
        if (m) {
          dq = m[0];
          cur += dq;
          i += dq.length;
        } else if (cleaned[i] === ';') {
          statements.push(cur);
          cur = '';
          i++;
        } else {
          cur += cleaned[i++];
        }
      }
    }
    if (cur.trim()) statements.push(cur);

    const stmts = statements.map((s) => s.trim()).filter(Boolean);

    for (const stmt of stmts) {
      await db.query(stmt);
    }

    await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
    console.log(`  ✓ applied migration: ${file}`);
  }
}
