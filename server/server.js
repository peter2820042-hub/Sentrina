import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '.env') });

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import cron from 'node-cron';
import db from './config/db.js';
import { requireAdminOrStaff } from './middlewares/auth.js';
import { initSocket } from './socket.js';
import { startBillingReminderCron } from './cron/billingReminderCron.js';
import { startViolationOverdueCron } from './cron/violationOverdueCron.js';

// Import routes
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profiles.js';
import homeownerRoutes from './routes/homeowners.js';
import violationRoutes from './routes/violations.js';
import violationsGovernanceRoutes from './routes/violationsGovernance.js';
import billRoutes from './routes/bills.js';
import billsNotificationRoutes from './routes/billsNotification.js';
import paymentRoutes from './routes/payments.js';
import auditRoutes from './routes/audit.js';
import notificationRoutes from './routes/notifications.js';
import dashboardRoutes from './routes/dashboard.js';
import passwordResetRoutes from './routes/password-reset.js';
import reportsRoutes from './routes/reports.js';
import householdRoutes from './routes/household.js';
import emergencyRoutes from './routes/emergencies.js';


// ============ MIDDLEWARE ===

// Simple in-memory rate limiter with cleanup and size limit
const rateLimitStore = new Map();
const MAX_STORE_SIZE = 10000;
const MAX_AGE_MS = 60000;

setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
  if (rateLimitStore.size > MAX_STORE_SIZE) {
    const entries = Array.from(rateLimitStore.entries());
    rateLimitStore.clear();
    entries.slice(-MAX_STORE_SIZE / 2).forEach(([k, v]) => rateLimitStore.set(k, v));
  }
}, 30000);

const rateLimit = (maxRequests = 5, windowMs = 60000) => {
  return (req, res, next) => {
    const key = req.ip || req.headers['x-forwarded-for'];
    const now = Date.now();
    
    if (!rateLimitStore.has(key)) {
      rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }
    
    const record = rateLimitStore.get(key);
    
    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
      return next();
    }
    
    if (record.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    
    record.count++;
    next();
  };
};

const app = express();
const httpServer = createServer(app);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
export const io = new Server(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log('New WebSockets client connected:', socket.id);
  socket.on('join', (data) => {
    if (data && data.userId && data.userType) {
      socket.join('user:' + data.userId + ':' + data.userType);
    }
  });
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});
initSocket(io);

const corsOptions = {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
  credentials: true
};

app.use(cors(corsOptions));

app.enable('trust proxy');

if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.secure) {
      return next();
    }
    return res.redirect(`https://${req.hostname}${req.url}`);
  });
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.message.includes('request entity too large')) {
    console.error('Payload too large error:', err.message);
    return res.status(413).json({ error: 'Request entity too large. Please use a smaller image.' });
  }
  next(err);
});

import jwt from 'jsonwebtoken';

// ============ ROUTES ===

app.use("/api", rateLimit(1000, 60000));

// Global JWT Validation Middleware for /api/* routes
app.use('/api', (req, res, next) => {
  const openRoutes = ['/login', '/register', '/check-block-lot', '/password-reset', '/payments/paymongo-success', '/dashboard'];
  const isOpenRoute = openRoutes.some(route => req.path.startsWith(route));
  
  if (isOpenRoute) {
    return next();
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  const jwtSecret = process.env.JWT_SECRET;

  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, jwtSecret, (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Session expired or invalid token' });
      }
      req.jwtUser = decoded;
      next();
    });
  } else {
    return res.status(401).json({ error: 'Unauthorized. Please login again.' });
  }
});

  app.use('/api', (req, res, next) => {
    res.on('finish', () => {
      if (req.method !== 'GET' && res.statusCode >= 200 && res.statusCode < 300) {
        io.emit('dashboard_update');
      }
    });
    next();
  });

  app.use('/api', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/homeowners', homeownerRoutes);
app.use('/api/violations', violationsGovernanceRoutes);
app.use('/api/violations', violationRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/bills', billsNotificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api', householdRoutes);
app.use('/api/emergencies', emergencyRoutes);
app.use('/api/password-reset', passwordResetRoutes);

app.get('/api/dashboard-stats', (req, res) => {
  req.url = '/stats';
  dashboardRoutes(req, res, () => {});
});

// ============ Run migrations on startup ===========
const runMigrations = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        user_role VARCHAR(50) NOT NULL,
        token VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS signed_accounts (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        lot_number VARCHAR(50),
        block VARCHAR(50),
        email VARCHAR(255),
        phone VARCHAR(20),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const { runMigrationFiles } = await import('./config/migrate-runner.mjs');
    await runMigrationFiles();
  } catch (e) {
    console.error('Migration error:', e.message);
  }
};

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET environment variable is required and must be at least 32 characters');
    }
    await runMigrations();
    await db.getPool();
    const PORT = process.env.PORT || 3001;
    
    io.on('connection', (socket) => {
      console.log('New WebSockets client connected:', socket.id);
      socket.on('join', (data) => {
        if (data && data.userId && data.userType) {
          socket.join('user:' + data.userId + ':' + data.userType);
        }
      });
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    const server = httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });

    // ---- Overdue automation via node-cron: runs exactly at 12:00 AM every day & on server startup ----
    const { runOverdueMarking } = await import('./server-overdue.js');
    try {
      const initOverdue = await runOverdueMarking(db);
      if (initOverdue.total > 0) {
        console.log(`[Startup] Marked ${initOverdue.total} overdue record(s) (${initOverdue.billsUpdated} bills, ${initOverdue.violationsUpdated} violations)`);
        io.emit('dashboard_update');
      }
    } catch (e) {
      console.error('[Startup] Overdue check error:', e.message);
    }

    cron.schedule('0 0 * * *', async () => {
      try {
        const r = await runOverdueMarking(db);
        if (r.total > 0) {
          console.log(`[Cron] Overdue automation marked ${r.total} record(s) as overdue (${r.billsUpdated} bills, ${r.violationsUpdated} violations)`);
          io.emit('dashboard_update');
        }
      } catch (err) {
        console.error('[Cron] Overdue automation error:', err.message);
      }
    });
    console.log('[Cron] Overdue automation scheduled at 12:00 AM daily');
    startBillingReminderCron();
    startViolationOverdueCron();

    // ---- Pending to Unpaid automation via node-cron: runs every minute ----
    const { runPendingToUnpaidMarking } = await import('./server-overdue.js');
    cron.schedule('* * * * *', async () => {
      try {
        const r = await runPendingToUnpaidMarking(db);
        if (r.violationsUpdated > 0 || r.billsUpdated > 0) {
          console.log(`[Cron] Pending to Unpaid automation marked ${r.violationsUpdated} violation(s) and ${r.billsUpdated} bill(s) as unpaid`);
          io.emit('dashboard_update');
        }
      } catch (err) {
        console.error('[Cron] Pending to Unpaid automation error:', err.message);
      }
    });
    console.log('[Cron] Pending to Unpaid automation scheduled every minute');

    const gracefulShutdown = async (signal) => {
      console.log(`\n${signal} received, shutting down gracefully...`);
      server.close(async () => {
        try {
          await db.end();
          console.log('Database pool closed');
          process.exit(0);
        } catch (err) {
          console.error('Error closing database pool:', err.message);
          process.exit(1);
        }
      });
      setTimeout(() => {
        console.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.stack);
    process.exit(1);
  }
};

// Combined manual trigger for overdue marking (bills + violations)
app.post('/api/run-overdue', requireAdminOrStaff, async (req, res) => {
  try {
    const { runOverdueMarking } = await import('./server-overdue.js');
    const result = await runOverdueMarking(db);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

startServer();

