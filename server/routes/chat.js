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
      `SELECT cm.id, cm.sender_id, cm.sender_role, cm.body, cm.read_at,
              cm.created_at, cm.edited_at, cm.unsent_at, cm.delivered_at
       FROM chat_messages cm
       LEFT JOIN chat_message_removals cmr
         ON cmr.message_id = cm.id
        AND cmr.user_id = $2
        AND cmr.user_role = $3
       WHERE cm.thread_id = $1
         AND cmr.message_id IS NULL
       ORDER BY cm.created_at ASC, cm.id ASC
       LIMIT 200`,
      [threadResult.rows[0].id, getUser(req).id, getUser(req).role]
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
      `INSERT INTO chat_messages (thread_id, sender_id, sender_role, body, delivered_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING id, sender_id, sender_role, body, read_at, created_at,
                 edited_at, unsent_at, delivered_at`,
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

router.put('/threads/:homeownerId/messages/:messageId', async (req, res) => {
  try {
    const homeownerId = Number(req.params.homeownerId);
    const messageId = Number(req.params.messageId);
    const user = getUser(req);
    if (
      !Number.isInteger(homeownerId)
      || !Number.isInteger(messageId)
      || !(await validateHomeownerAccess(req, homeownerId))
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!body) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    if (body.length > 2000) {
      return res.status(400).json({ error: 'Message is too long' });
    }

    const result = await db.query(
      `UPDATE chat_messages cm
       SET body = $5, edited_at = CURRENT_TIMESTAMP
       FROM chat_threads ct
       WHERE cm.thread_id = ct.id
         AND ct.homeowner_id = $1
         AND cm.id = $2
         AND cm.sender_id = $3
         AND cm.sender_role = $4
         AND cm.unsent_at IS NULL
       RETURNING cm.id, cm.sender_id, cm.sender_role, cm.body, cm.read_at,
                 cm.created_at, cm.edited_at, cm.unsent_at, cm.delivered_at`,
      [homeownerId, messageId, user.id, user.role, body]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Message not found or cannot be edited' });
    }

    const payload = { ...result.rows[0], homeowner_id: homeownerId };
    io.to(`user:${homeownerId}:homeowner`).emit('chat_message_updated', payload);
    res.json({ data: payload });
  } catch (error) {
    console.error('Chat edit error:', error);
    res.status(500).json({ error: 'Failed to edit chat message' });
  }
});

router.post('/threads/:homeownerId/messages/:messageId/remove', async (req, res) => {
  try {
    const homeownerId = Number(req.params.homeownerId);
    const messageId = Number(req.params.messageId);
    const user = getUser(req);
    if (
      !Number.isInteger(homeownerId)
      || !Number.isInteger(messageId)
      || !(await validateHomeownerAccess(req, homeownerId))
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await db.query(
      `INSERT INTO chat_message_removals (message_id, user_id, user_role)
       SELECT cm.id, $3, $4
       FROM chat_messages cm
       JOIN chat_threads ct ON ct.id = cm.thread_id
       WHERE ct.homeowner_id = $1 AND cm.id = $2
       ON CONFLICT (message_id, user_id, user_role) DO NOTHING
       RETURNING message_id`,
      [homeownerId, messageId, user.id, user.role]
    );

    const exists = result.rowCount > 0 || (await db.query(
      `SELECT 1
       FROM chat_messages cm
       JOIN chat_threads ct ON ct.id = cm.thread_id
       WHERE ct.homeowner_id = $1 AND cm.id = $2`,
      [homeownerId, messageId]
    )).rowCount > 0;
    if (!exists) {
      return res.status(404).json({ error: 'Message not found' });
    }

    io.to(`user:${user.id}:${user.role}`).emit('chat_message_removed', {
      homeowner_id: homeownerId,
      message_id: messageId
    });
    res.json({ success: true, messageId });
  } catch (error) {
    console.error('Chat remove error:', error);
    res.status(500).json({ error: 'Failed to remove chat message' });
  }
});

router.delete('/threads/:homeownerId/messages/:messageId', async (req, res) => {
  try {
    const homeownerId = Number(req.params.homeownerId);
    const messageId = Number(req.params.messageId);
    const user = getUser(req);

    if (
      !Number.isInteger(homeownerId)
      || !Number.isInteger(messageId)
      || !(await validateHomeownerAccess(req, homeownerId))
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await db.query(
      `UPDATE chat_messages cm
       SET body = 'Message unsent', unsent_at = CURRENT_TIMESTAMP
       FROM chat_threads ct
       WHERE cm.thread_id = ct.id
         AND ct.homeowner_id = $1
         AND cm.id = $2
         AND cm.sender_id = $3
         AND cm.sender_role = $4
         AND cm.unsent_at IS NULL
       RETURNING cm.id, cm.sender_id, cm.sender_role, cm.body, cm.read_at,
                 cm.created_at, cm.edited_at, cm.unsent_at, cm.delivered_at`,
      [homeownerId, messageId, user.id, user.role]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Message not found or cannot be unsent' });
    }

    const payload = { ...result.rows[0], homeowner_id: homeownerId };
    io.to(`user:${homeownerId}:homeowner`).emit('chat_message_unsent', payload);

    res.json({ data: payload });
  } catch (error) {
    console.error('Chat unsend error:', error);
    res.status(500).json({ error: 'Failed to unsend chat message' });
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

    const result = await db.query(`
      UPDATE chat_messages cm
      SET read_at = COALESCE(cm.read_at, CURRENT_TIMESTAMP)
      FROM chat_threads ct
      WHERE cm.thread_id = ct.id
        AND ct.homeowner_id = $1
        AND cm.sender_role = ANY($2::varchar[])
        AND cm.read_at IS NULL
      RETURNING cm.id, cm.sender_id, cm.sender_role, cm.read_at
    `, [homeownerId, senderRoles]);

    const receiptsBySender = new Map();
    result.rows.forEach((message) => {
      const key = `${message.sender_id}:${message.sender_role}`;
      const receipt = receiptsBySender.get(key) || {
        senderId: message.sender_id,
        senderRole: message.sender_role,
        messageIds: [],
        readAt: message.read_at
      };
      receipt.messageIds.push(message.id);
      receiptsBySender.set(key, receipt);
    });

    receiptsBySender.forEach((receipt) => {
      io.to(`user:${receipt.senderId}:${receipt.senderRole}`).emit('chat_read_receipt', {
        homeowner_id: homeownerId,
        message_ids: receipt.messageIds,
        read_at: receipt.readAt
      });
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Chat read error:', error);
    res.status(500).json({ error: 'Failed to mark chat messages as read' });
  }
});

export default router;
