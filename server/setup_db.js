import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load root .env
dotenv.config({ path: join(__dirname, '..', '.env') });

const { Client } = pg;

async function setupDatabase() {
  const dbUser = process.env.DATABASE_USER || 'postgres';
  const dbHost = process.env.DATABASE_HOST || 'localhost';
  const dbName = process.env.DATABASE_NAME || 'sentrina_db';
  const dbPassword = process.env.DATABASE_PASSWORD;
  const dbPort = parseInt(process.env.DATABASE_PORT, 10) || 5432;

  if (!dbPassword) {
    console.error('❌ Error: DATABASE_PASSWORD is required in .env file!');
    process.exit(1);
  }

  console.log(`=======================================================`);
  console.log(`🚀 SENTRINA DATABASE INITIALIZER & SETUP`);
  console.log(`Target Database: ${dbName} at ${dbHost}:${dbPort} (User: ${dbUser})`);
  console.log(`=======================================================\n`);

  // Step 1: Connect to default postgres DB to ensure target database exists
  console.log(`1️⃣  Checking if database "${dbName}" exists...`);
  const rootClient = new Client({
    user: dbUser,
    host: dbHost,
    database: 'postgres',
    password: dbPassword,
    port: dbPort,
  });

  try {
    await rootClient.connect();
    const checkDbRes = await rootClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1;`,
      [dbName]
    );

    if (checkDbRes.rows.length === 0) {
      console.log(`Creating database "${dbName}"...`);
      await rootClient.query(`CREATE DATABASE "${dbName}";`);
      console.log(`✅ Database "${dbName}" created successfully!`);
    } else {
      console.log(`ℹ️  Database "${dbName}" already exists.`);
    }
  } catch (err) {
    console.warn(`⚠️  Warning during database check: ${err.message}. Proceeding to connect...`);
  } finally {
    await rootClient.end();
  }

  // Step 2: Connect to target database and execute database_complete_schema.sql
  console.log(`\n2️⃣  Connecting to "${dbName}" and creating tables...`);
  const client = new Client({
    user: dbUser,
    host: dbHost,
    database: dbName,
    password: dbPassword,
    port: dbPort,
  });

  try {
    await client.connect();

    const sqlPath = join(__dirname, 'database_complete_schema.sql');
    if (!fs.existsSync(sqlPath)) {
      console.error(`❌ Error: Schema file not found at ${sqlPath}`);
      process.exit(1);
    }

    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    console.log(`Executing ${sqlPath}...`);
    await client.query(sqlContent);

    console.log(`\n🎉 SUCCESS! All tables, constraints, and indexes were created!`);
    console.log(`Ready to use on this machine.`);
  } catch (err) {
    console.error(`❌ Error executing schema:`, err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setupDatabase();

