import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

// Pool initialization with proper concurrent-safe handling
let pool = null;
let poolInitPromise = null;

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;
const CONNECTION_TIMEOUT_MS = 10000;

const createPool = async () => {
  const dbPassword = process.env.DATABASE_PASSWORD;
  if (!dbPassword) {
    throw new Error('DATABASE_PASSWORD is required in .env file');
  }

  const poolConfig = {
    user: process.env.DATABASE_USER || 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    database: process.env.DATABASE_NAME || 'sentrina_db',
    password: dbPassword,
    port: parseInt(process.env.DATABASE_PORT) || 5432,
    connectionTimeout: CONNECTION_TIMEOUT_MS,
    idleTimeoutMillis: 30000,
    max: 20,
    // Emit error events for better monitoring
    allowExitOnIdle: false,
  };

  const newPool = new Pool(poolConfig);

  await newPool.connect();

  // Test the connection with a simple query
  await newPool.query('SELECT NOW()');

  // Listen for errors
  newPool.on('error', (err) => {
    console.error('? Database pool error:', {
      message: err.message,
      code: err.code,
      detail: err.detail,
    });
  });

  return newPool;
};

// Concurrent-safe pool initialization: if multiple calls arrive simultaneously,
// they all share the same in-progress promise instead of throwing
const getPool = async () => {
  if (pool) return pool;

  if (poolInitPromise) {
    return poolInitPromise;
  }

  poolInitPromise = (async () => {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      if (pool) return pool;
      try {

        pool = await createPool();

        return pool;
      } catch (error) {
        console.error(`? Connection attempt ${attempt + 1} failed: ${error.message}`);
        if (attempt < MAX_RETRIES - 1) {

          await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        }
      }
    }
    throw new Error(
      `Failed to connect to PostgreSQL after ${MAX_RETRIES} attempts.\n` +
      'Check:\n' +
      '1. PostgreSQL is running\n' +
      '2. .env file has correct credentials\n' +
      '3. Database exists and user has access'
    );
  })();

  try {
    return await poolInitPromise;
  } finally {
    poolInitPromise = null;
  }
};

// Health check method
const healthCheck = async () => {
  try {
    const p = await getPool();
    await p.query('SELECT 1');
    return { status: 'healthy', timestamp: new Date().toISOString() };
  } catch (error) {
    return { status: 'unhealthy', error: error.message, timestamp: new Date().toISOString() };
  }
};

const resetPool = () => {
  pool = null;
  poolInitPromise = null;
};

export default {
  query: async (...args) => (await getPool()).query(...args),
  connect: async (...args) => (await getPool()).connect(...args),
  end: async (...args) => {
    if (pool) {
      await pool.end();
      pool = null;
    }
    poolInitPromise = null;
  },
  healthCheck,
  resetPool,
  getPool,
};
