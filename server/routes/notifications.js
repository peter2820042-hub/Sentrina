// ============ NOTIFICATIONS ROUTES ============
// Get and manage notifications for users

import express from 'express';
import pool from '../config/db.js';
import { getHomeownerByLotBlock } from '../utils/helpers.js';
import { io } from '../socket.js';
import { sendNoticeSchema, validate } from '../utils/validate.js';
import { requireAdminStaffOrGuard } from '../middlewares/auth.js';

const router = express.Router();

// Helper function to ensure notifications table exists
const ensureNotificationsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        type VARCHAR(50),
        title VARCHAR(255),
        message TEXT,
        status VARCHAR(20) DEFAULT 'unread',
        related_id INTEGER,
        related_type VARCHAR(50),
        user_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  } catch (error) {
    console.error('Error ensuring notifications table:', error);
  }
};

// Get user from JWT claims
const getUserFromRequest = (req) => req.jwtUser || null;

// ============ NOTIFICATION HELPER FUNCTIONS ============
// These can be imported and used by other routes

export const createNotification = async (pool, { userId, type, title, message, relatedId, relatedType, userType = 'homeowner' }) => {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, status, related_id, related_type, user_type) 
       VALUES ($1, $2, $3, $4, 'unread', $5, $6, $7)
       ON CONFLICT DO NOTHING`,
      [userId, type, title, message, relatedId, relatedType, userType]
    );

    try {
      io.to(`user:${userId}:${userType}`).emit('newNotification', {
        userId,
        userType,
        type,
        title,
        message,
        relatedId,
        relatedType,
        status: 'unread',
      });
    } catch (socketError) {
      console.error('Socket emit error in createNotification:', socketError.message);
    }
  } catch (insertError) {
    if (insertError.code !== '23505') {
      throw insertError;
    }
  }
};

export const createResidentNotification = async (pool, { residentId, type, title, message, relatedId, relatedType, userType = 'homeowner' }) => {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, status, related_id, related_type, user_type) 
       VALUES ($1, $2, $3, $4, 'unread', $5, $6, $7)
       ON CONFLICT DO NOTHING`,
      [residentId, type, title, message, relatedId, relatedType, userType]
    );

    try {
      io.to(`user:${residentId}:${userType}`).emit('newNotification', {
        userId: residentId,
        userType,
        type,
        title,
        message,
        relatedId,
        relatedType,
        status: 'unread',
      });
    } catch (socketError) {
      console.error('Socket emit error in createResidentNotification:', socketError.message);
    }
  } catch (insertError) {
    if (insertError.code !== '23505') {
      throw insertError;
    }
  }
};

export const broadcastToAdminsAndStaff = async (pool, { type, title, message, relatedId, relatedType }) => {
  const [admins, staffs, guards] = await Promise.all([
    pool.query('SELECT id FROM admins WHERE status = $1', ['active']),
    pool.query('SELECT id FROM staffs WHERE status = $1', ['active']),
    pool.query('SELECT id FROM guards WHERE status = $1', ['active']),
  ]);

  const userIds = [
    ...admins.rows.map(r => ({ id: r.id, userType: 'admin' })),
    ...staffs.rows.map(r => ({ id: r.id, userType: 'staff' })),
    ...guards.rows.map(r => ({ id: r.id, userType: 'guard' })),
  ];

  if (userIds.length === 0) return;

  const recentDuplicateCheck = await pool.query(
    `SELECT user_id, user_type FROM notifications
     WHERE (user_id, user_type) IN (SELECT unnest($1::int[]), unnest($2::text[]))
     AND type = $3
     AND title = $4
     AND message = $5
     AND created_at > NOW() - INTERVAL '5 minutes'`,
    [userIds.map(u => u.id), userIds.map(u => u.userType), type, title, message]
  );

  const existingUserIds = new Set(recentDuplicateCheck.rows.map(r => `${r.user_id}:${r.user_type}`));
  const newUserIds = userIds.filter(({ id, userType }) => !existingUserIds.has(`${id}:${userType}`));

  if (newUserIds.length === 0) return;

  await Promise.all(
    newUserIds.map(({ id, userType }) =>
      pool.query(
        `INSERT INTO notifications (user_id, type, title, message, status, related_id, related_type, user_type)
         VALUES ($1, $2, $3, $4, 'unread', $5, $6, $7)
         ON CONFLICT DO NOTHING`,
        [id, type, title, message, relatedId || null, relatedType || '', userType]
      )
    )
  );

  for (const { id, userType } of newUserIds) {
    try {
      io.to(`user:${id}:${userType}`).emit('newNotification', {
        userId: id,
        userType,
        type,
        title,
        message,
        relatedId,
        relatedType,
        status: 'unread',
      });
    } catch (socketError) {
      console.error('Socket emit error in broadcastToAdminsAndStaff:', socketError.message);
    }
  }
};

// ============ GET ALL NOTIFICATIONS ============
router.get('/', async (req, res) => {
  try {
    await ensureNotificationsTable();
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (req.query.status) {
      conditions.push(`status = $${idx++}`);
      values.push(req.query.status);
    }
    if (req.query.userType) {
      conditions.push(`user_type = $${idx++}`);
      values.push(req.query.userType);
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(title) LIKE $${idx++} OR
        LOWER(message) LIKE $${idx++} OR
        LOWER(type) LIKE $${idx++}
      )`);
      values.push(q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM notifications ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT *
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    res.json({
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } });
  }
});

// ============ GET NOTIFICATIONS FOR USER ============
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [`user_id = $1`];
    const values = [userId];
    let idx = 2;

    if (req.query.status) {
      conditions.push(`status = $${idx++}`);
      values.push(req.query.status);
    }
    if (req.query.userType) {
      conditions.push(`user_type = $${idx++}`);
      values.push(req.query.userType);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const countSql = `SELECT COUNT(*) as count FROM notifications ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT *
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    res.json({
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    res.status(500).json({ data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } });
  }
});

// ============ GET NOTIFICATIONS FOR LOGGED IN USER ============
router.get('/my-notifications', async (req, res) => {
  try {
    await ensureNotificationsTable();
    const user = getUserFromRequest(req);

    if (!user) {
      return res.json({ data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [`user_id = $1`, `user_type = $2`];
    const values = [user.id, user.role];
    let idx = 3;

    if (req.query.status) {
      conditions.push(`status = $${idx++}`);
      values.push(req.query.status);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const countSql = `SELECT COUNT(*) as count FROM notifications ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT *
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    res.json({
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } });
  }
});

// ============ GET UNREAD COUNT ============
router.get('/unread-count', async (req, res) => {
  try {
    await ensureNotificationsTable();
    const user = getUserFromRequest(req);
    
    if (!user) {
      return res.json({ count: 0 });
    }
    
    let result;
    if (user.role === 'homeowner') {
      result = await pool.query(
        'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND status = $2 AND user_type = $3',
        [user.id, 'unread', 'homeowner']
      );
    } else if (user.role === 'guard') {
      result = await pool.query(
        'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND status = $2 AND user_type = $3',
        [user.id, 'unread', 'guard']
      );
    } else {
      result = await pool.query(
        'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND status = $2 AND user_type = $3',
        [user.id, 'unread', 'admin']
      );
    }
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.json({ count: 0 });
  }
});

// ============ MARK AS READ ============
router.put('/:id/read', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE notifications SET status = $1 WHERE id = $2 RETURNING *',
      ['read', req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ MARK ALL READ ============
router.put('/mark-all-read', async (req, res) => {
  try {
    const user = getUserFromRequest(req);
    
    if (!user) {
      return res.json({ success: true, message: 'No user found' });
    }
    
    let userType = 'admin';
    if (user.role === 'homeowner') userType = 'homeowner';
    else if (user.role === 'guard') userType = 'guard';
    
    await pool.query(
      'UPDATE notifications SET status = $1 WHERE user_id = $2 AND status = $3 AND user_type = $4',
      ['read', user.id, 'unread', userType]
    );
    
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all as read:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE NOTIFICATION ============
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM notifications WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ SEND NOTICE (Announcement) ============
router.post('/send-notice', requireAdminStaffOrGuard, validate(sendNoticeSchema), async (req, res) => {
  try {
    await ensureNotificationsTable();
    
    const { lot_number, block, title, message, send_to_all } = req.validatedBody;
    
    if (!title || !message) {
      return res.status(400).json({ error: 'Title and message are required' });
    }
    
     if (send_to_all) {
       const homeowners = await pool.query('SELECT id FROM homeowners');
       
       if (homeowners.rows.length === 0) {
         return res.status(404).json({ error: 'No homeowners found' });
       }
       
      const homeownerIds = homeowners.rows.map(r => r.id);
      const values = homeownerIds.map(id => `(${id}, 'announcement', $1, $2, 'unread', 'bulk_announcement', 'homeowner')`).join(', ');
      
      await pool.query(
        `INSERT INTO notifications (user_id, type, title, message, status, related_type, user_type) 
         VALUES ${values}`,
        [title, message]
      );
      
      res.json({ 
        success: true, 
       message: `Announcement sent to ${homeowners.rows.length} homeowners!`,
       count: homeowners.rows.length
      });
  } else {
      if (!lot_number || !block) {
        return res.status(400).json({ error: 'Lot number and block are required for single notice' });
      }
      
      const homeowner = await getHomeownerByLotBlock(lot_number, block);
      
      if (!homeowner) {
        return res.status(404).json({ error: 'Homeowner not found' });
      }
      
      try {
        await pool.query(
          `INSERT INTO notifications (user_id, type, title, message, status, related_type, user_type)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT DO NOTHING`,
          [homeowner.id, 'notice', title, message, 'unread', 'violation_notice', 'homeowner']
        );
      } catch (insertError) {
        if (insertError.code !== '23505') {
          throw insertError;
        }
      }
      
      res.json({ success: true, message: 'Notice sent successfully!' });
    }
  } catch (error) {
    console.error('Error sending notice:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
