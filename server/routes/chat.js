import express from 'express';
import db from '../config/db.js';
import { io } from '../socket.js';
import { requireAnyAuthenticated } from '../middlewares/auth.js';

const router = express.Router();
router.use(requireAnyAuthenticated);

const getUser = (req) => req.jwtUser;

const ensureThread = async (homeownerId) => {
  const result = await db.query(
    `INSERT INTO chat_threads (homeowner_id)
     VALUES ($1)
     ON CONFLICT (homeowner_id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
     RETURNING id`,
    [homeownerId]
  );
  return result.rows[0].id;
};

const validateHomeownerAccess = async (req, homeownerId) => {
  const user = getUser(req);
  if (user.role === 'homeowner' && String(user.id) !== String(homeownerId)) {
    return false;
  }
  return true;
};

router.get('/conversations', async (req, res) => {
  try {
    const user = getUser(req);

    if (user.role === 'homeowner') {
      const result = await db.query(
        `SELECT id, full_name, lot_number, block
         FROM homeowners
         WHERE id = $1`,
        [user.id]
      );
      return res.json({ data: result.rows });
    }

    const result = await db.query(`
      SELECT h.id,
             h.full_name,
             h.lot_number,
             h.block,
             m.body AS last_message,
             m.created_at AS last_message_at,
             (
               SELECT COUNT(*)
               FROM chat_threads t2
               JOIN chat_messages m2 ON m2.thread_id = t2.id
               WHERE t2.homeowner_id = h.id
                 AND m2.sender_role = 'homeowner'
                 AND m2.read_at IS NULL
             )::integer AS unread_count
      FROM homeowners h
      LEFT JOIN LATERAL (
        SELECT cm.body, cm.created_at
        FROM chat_threads ct
        JOIN chat_messages cm ON cm.thread_id = ct.id
        WHERE ct.homeowner_id = h.id
        ORDER BY cm.created_at DESC
        LIMIT 1
      ) m ON true
      WHERE h.status = 'active'
      ORDER BY m.created_at DESC NULLS LAST, h.full_name ASC
    `);

    res.json({ data: result.rows });
  } catch (error) {
    console.error('Chat conversations error:', error);
    res.status(500).json({ error: 'Failed to load conversations' });
  }
});

router.get('/threads/:homeownerId/messages', async (req, res) => {
  try {
    const homeownerId = Number(req.params.homeownerId);
    if (!Number.isInteger(homeownerId) || !(await validateHomeownerAccess(req, homeownerId))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const threadResult = await db.query(
      'SELECT id FROM chat_threads WHERE homeowner_id = $1',
      [homeownerId]
    );
    if (threadResult.rows.length === 0) {
      return res.json({ data: [] });
    }

    const result = await db.query(
      `SELECT id, sender_id, sender_role, body, read_at, created_at
       FROM chat_messages
       WHERE thread_id = $1
       ORDER BY created_at ASC, id ASC
       LIMIT 200`,
      [threadResult.rows[0].id]
    );
    res.json({ data: result.rows });
  } catch (error) {
    console.error('Chat messages error:', error);
    res.status(500).json({ error: 'Failed to load chat messages' });
  }
});

router.post('/threads/:homeownerId/messages', async (req, res) => {
  try {
    const homeownerId = Number(req.params.homeownerId);
    const user = getUser(req);
    if (!Number.isInteger(homeownerId) || !(await validateHomeownerAccess(req, homeownerId))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!body) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    if (body.length > 2000) {
      return res.status(400).json({ error: 'Message is too long' });
    }

    const homeownerResult = await db.query(
      'SELECT id FROM homeowners WHERE id = $1 AND status = $2',
      [homeownerId, 'active']
    );
    if (homeownerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }

    const threadId = await ensureThread(homeownerId);
    const result = await db.query(
      `INSERT INTO chat_messages (thread_id, sender_id, sender_role, body)
       VALUES ($1, $2, $3, $4)
       RETURNING id, sender_id, sender_role, body, read_at, created_at`,
      [threadId, user.id, user.role, body]
    );
    await db.query(
      'UPDATE chat_threads SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [threadId]
    );

    const message = result.rows[0];
    const payload = { ...message, homeowner_id: homeownerId };

    io.to(`user:${homeownerId}:homeowner`).emit('chat_message', payload);

    res.status(201).json({ data: payload });
  } catch (error) {
    console.error('Chat send error:', error);
    res.status(500).json({ error: 'Failed to send chat message' });
  }
});

router.put('/threads/:homeownerId/read', async (req, res) => {
  try {
    const homeownerId = Number(req.params.homeownerId);
    const user = getUser(req);
    if (!Number.isInteger(homeownerId) || !(await validateHomeownerAccess(req, homeownerId))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const readerRole = user.role === 'homeowner' ? 'homeowner' : 'office';
    const senderRoles = readerRole === 'homeowner'
      ? ['admin', 'staff']
      : ['homeowner'];

    await db.query(`
      UPDATE chat_messages cm
      SET read_at = COALESCE(cm.read_at, CURRENT_TIMESTAMP)
      FROM chat_threads ct
      WHERE cm.thread_id = ct.id
        AND ct.homeowner_id = $1
        AND cm.sender_role = ANY($2::varchar[])
        AND cm.read_at IS NULL
    `, [homeownerId, senderRoles]);

    res.json({ success: true });
  } catch (error) {
    console.error('Chat read error:', error);
    res.status(500).json({ error: 'Failed to mark chat messages as read' });
  }
});

export default router;
