import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load root .env
dotenv.config({ path: join(__dirname, '..', '.env') });

import db from './config/db.js';

async function generateSchemaDump() {
  try {
    console.log('Connecting to database...');

    const tablesRes = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

    const tables = tablesRes.rows.map(r => r.table_name);
    console.log(`Found ${tables.length} tables:`, tables);

    let sqlOutput = `-- ==========================================================================\n`;
    sqlOutput += `-- SENTRINA COMPLETE DATABASE SCHEMA DUMP / QUERY SCRIPT\n`;
    sqlOutput += `-- Generated on: ${new Date().toISOString()}\n`;
    sqlOutput += `-- Total Tables: ${tables.length}\n`;
    sqlOutput += `-- ==========================================================================\n\n`;
    sqlOutput += `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";\nCREATE EXTENSION IF NOT EXISTS "pgcrypto";\n\n`;

    for (const table of tables) {
      sqlOutput += `-- --------------------------------------------------------------------------\n`;
      sqlOutput += `-- Table: ${table}\n`;
      sqlOutput += `-- --------------------------------------------------------------------------\n`;
      sqlOutput += `CREATE TABLE IF NOT EXISTS public.${table} (\n`;

      const colsRes = await db.query(`
        SELECT 
          column_name, 
          data_type, 
          character_maximum_length,
          numeric_precision,
          numeric_scale,
          is_nullable, 
          column_default,
          udt_name
        FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position;
      `, [table]);

      const pkRes = await db.query(`
        SELECT ccu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage ccu 
          ON tc.constraint_name = ccu.constraint_name
          AND tc.table_schema = ccu.table_schema
        WHERE tc.constraint_type = 'PRIMARY KEY' 
          AND tc.table_schema = 'public'
          AND tc.table_name = $1;
      `, [table]);
      const pks = pkRes.rows.map(r => r.column_name);

      const colDefs = colsRes.rows.map(col => {
        let typeStr = col.data_type;
        if (typeStr === 'character varying') {
          typeStr = col.character_maximum_length ? `VARCHAR(${col.character_maximum_length})` : 'VARCHAR';
        } else if (typeStr === 'character') {
          typeStr = col.character_maximum_length ? `CHAR(${col.character_maximum_length})` : 'CHAR';
        } else if (typeStr === 'numeric') {
          typeStr = col.numeric_precision ? `NUMERIC(${col.numeric_precision}, ${col.numeric_scale || 0})` : 'NUMERIC';
        } else if (typeStr === 'USER-DEFINED') {
          typeStr = col.udt_name;
        } else {
          typeStr = typeStr.toUpperCase();
        }

        let def = `    ${col.column_name} ${typeStr}`;
        if (col.is_nullable === 'NO') {
          def += ' NOT NULL';
        }
        if (col.column_default !== null) {
          def += ` DEFAULT ${col.column_default}`;
        }
        return def;
      });

      if (pks.length > 0) {
        colDefs.push(`    PRIMARY KEY (${pks.join(', ')})`);
      }

      sqlOutput += colDefs.join(',\n') + '\n);\n\n';
    }

    console.log('Extracting foreign key constraints...');
    const fkRes = await db.query(`
      SELECT
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
      ORDER BY tc.table_name, kcu.column_name;
    `);

    if (fkRes.rows.length > 0) {
      sqlOutput += `-- ==========================================================================\n`;
      sqlOutput += `-- FOREIGN KEY CONSTRAINTS\n`;
      sqlOutput += `-- ==========================================================================\n`;
      for (const fk of fkRes.rows) {
        sqlOutput += `ALTER TABLE public.${fk.table_name} ADD CONSTRAINT ${fk.constraint_name} FOREIGN KEY (${fk.column_name}) REFERENCES public.${fk.foreign_table_name} (${fk.foreign_column_name}) ON DELETE CASCADE;\n`;
      }
      sqlOutput += '\n';
    }

    console.log('Extracting indexes...');
    const idxRes = await db.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname NOT LIKE '%_pkey'
      ORDER BY tablename, indexname;
    `);

    if (idxRes.rows.length > 0) {
      sqlOutput += `-- ==========================================================================\n`;
      sqlOutput += `-- INDEXES\n`;
      sqlOutput += `-- ==========================================================================\n`;
      for (const idx of idxRes.rows) {
        sqlOutput += `${idx.indexdef};\n`;
      }
      sqlOutput += '\n';
    }

    const targetPath = join(__dirname, 'database_complete_schema.sql');
    fs.writeFileSync(targetPath, sqlOutput, 'utf8');
    console.log(`\nSuccessfully created schema file at: ${targetPath}`);

    process.exit(0);
  } catch (err) {
    console.error('Error generating schema dump:', err);
    process.exit(1);
  }
}

generateSchemaDump();

