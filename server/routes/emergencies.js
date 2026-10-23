import express from 'express';
import pool from '../config/db.js';
import { broadcastToAdminsAndStaff, createNotification } from './notifications.js';
import { io } from '../socket.js';
import { emergencyCreateSchema, emergencyStatusSchema, validate } from '../utils/validate.js';
import { requireAdminOrStaff } from '../middlewares/auth.js';

const router = express.Router();

// Helper to safely get auth user from JWT claims
const getAuthUser = (req) => req.jwtUser || null;

// ============ GET ALL EMERGENCY ALERTS ============
// Used by Admin and Staff to view and dispatch emergency alerts
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let idx = 1;

    // Handle soft-delete archive
    const isArchivedRequested = req.query.isArchived === 'true' || req.query.is_archived === 'true';
    if (isArchivedRequested) {
      conditions.push(`deleted_at IS NOT NULL`);
    } else {
      conditions.push(`deleted_at IS NULL`);
    }

    if (req.query.status === 'handled') {
      conditions.push(`status IN ('acknowledged', 'resolved')`);
    } else if (req.query.status === 'active_only') {
      conditions.push(`status IN ('active', 'pending')`);
    } else if (req.query.status) {
      conditions.push(`status = $${idx++}`);
      values.push(req.query.status);
    }
    if (req.query.priority) {
      conditions.push(`priority = $${idx++}`);
      values.push(req.query.priority);
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(title) LIKE $${idx++} OR
        LOWER(description) LIKE $${idx++} OR
        LOWER(location) LIKE $${idx++} OR
        LOWER(alerted_by) LIKE $${idx++}
      )`);
      values.push(q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM emergency_alerts ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT *
      FROM emergency_alerts
      ${whereClause}
      ORDER BY 
        CASE WHEN status = 'active' THEN 1 
             WHEN status = 'pending' THEN 2
             WHEN status = 'acknowledged' THEN 3
             ELSE 4 
        END, 
        created_at DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    const mapped = result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      priority: row.priority || 'medium',
      location: row.location || 'N/A',
      status: row.status || 'active',
      userId: row.user_id,
      userType: row.user_type,
      alertedBy: row.alerted_by || 'Resident',
      block: row.block,
      lotNumber: row.lot_number,
      acknowledgedAt: row.acknowledged_at,
      resolvedAt: row.resolved_at,
      alertedAt: row.created_at,
      submittedAt: row.created_at,
      createdAt: row.created_at,
    }));

    res.json({
      data: mapped,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching emergency alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET EMERGENCY ALERTS FOR A HOMEOWNER ============
router.get('/user/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    const authUser = getAuthUser(req);
    const userId = authUser?.id;

    const result = await pool.query(
      `SELECT * FROM emergency_alerts 
       WHERE lot_number = $1 OR user_id = $2 OR alerted_by = $3
       ORDER BY created_at DESC`,
      [identifier, userId || 0, authUser?.username || identifier]
    );

    const mapped = result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      priority: row.priority || 'medium',
      location: row.location || 'N/A',
      status: row.status || 'pending',
      userId: row.user_id,
      userType: row.user_type,
      alertedBy: row.alerted_by || 'Resident',
      block: row.block,
      lotNumber: row.lot_number,
      acknowledgedAt: row.acknowledged_at,
      resolvedAt: row.resolved_at,
      alertedAt: row.created_at,
      submittedAt: row.created_at,
      createdAt: row.created_at,
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Error fetching user emergency alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CREATE EMERGENCY ALERT ============
router.post('/', validate(emergencyCreateSchema), async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const {
      title,
      description,
      priority = 'medium',
      location = 'N/A',
      block = authUser?.block || null,
      lotNumber = authUser?.lotNumber || authUser?.lot_number || null,
    } = req.validatedBody;

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const alertedBy =
      req.body.alertedBy ||
      authUser?.fullName ||
      authUser?.full_name ||
      authUser?.username ||
      (authUser?.username || 'Homeowner');

    const userType = req.body.userType || authUser?.role || 'homeowner';
    const userId = authUser?.id || null;
    const initialStatus = 'pending';

    const result = await pool.query(
      `INSERT INTO emergency_alerts 
        (title, description, priority, location, status, user_id, user_type, alerted_by, block, lot_number)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [title, description, priority, location, initialStatus, userId, userType, alertedBy, block, lotNumber]
    );

    const newAlert = result.rows[0];

    // Broadcast to Admins and Staff
    try {
      // Fire WebSocket event for instant UI update on Admin/Staff dashboards
      if (io) {
        io.emit('newEmergencyAlert', newAlert);
      }

      await broadcastToAdminsAndStaff(pool, {
        type: 'emergency_alert',
        title: `EMERGENCY ALERT: ${title}`,
        message: `${description} (Location: ${location || 'N/A'}, Priority: ${priority.toUpperCase()})`,
        relatedId: newAlert.id,
        relatedType: 'emergency',
        actorName: alertedBy,
      });
    } catch (notifErr) {
      console.error('Notification error on emergency alert:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      alert: {
        id: newAlert.id,
        title: newAlert.title,
        description: newAlert.description,
        priority: newAlert.priority,
        location: newAlert.location,
        status: newAlert.status,
        userId: newAlert.user_id,
        userType: newAlert.user_type,
        alertedBy: newAlert.alerted_by,
        block: newAlert.block,
        lotNumber: newAlert.lot_number,
        alertedAt: newAlert.created_at,
        submittedAt: newAlert.created_at,
        createdAt: newAlert.created_at,
      },
    });
  } catch (error) {
    console.error('Error creating emergency alert:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE STATUS (Acknowledge / Resolve) ============
router.put('/:id/status', validate(emergencyStatusSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.validatedBody;
    const authUser = getAuthUser(req);

    if (!['active', 'acknowledged', 'resolved', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    let query = '';
    let params = [];

    if (status === 'acknowledged') {
      const staffName = authUser?.fullName || authUser?.username || 'Staff on duty';
      query = `UPDATE emergency_alerts 
               SET status = $1, acknowledged_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
               WHERE id = $2 RETURNING *`;
      params = [status, id];
    } else if (status === 'resolved') {
      const staffName = authUser?.fullName || authUser?.username || 'Staff on duty';
      query = `UPDATE emergency_alerts 
               SET status = $1, resolved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
               WHERE id = $2 RETURNING *`;
      params = [status, id];
    } else {
      query = `UPDATE emergency_alerts 
               SET status = $1, updated_at = CURRENT_TIMESTAMP 
               WHERE id = $2 RETURNING *`;
      params = [status, id];
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    const updated = result.rows[0];

    // If report was filed by a homeowner, notify them about acknowledgement/resolution
    if (updated.user_id && updated.user_type === 'homeowner') {
      try {
        await createNotification(pool, {
          userId: updated.user_id,
          type: 'emergency_update',
          title: `Emergency Report ${status === 'acknowledged' ? 'Acknowledged' : 'Resolved'}`,
          message: `Your emergency report "${updated.title}" has been ${status} by staff ${authUser?.username || 'on duty'}.`,
          relatedId: updated.id,
          relatedType: 'emergency',
          userType: 'homeowner',
        });
      } catch (e) {
        console.error('Error sending resident notification:', e.message);
      }
    }

    res.json({
      success: true,
      alert: {
        id: updated.id,
        title: updated.title,
        description: updated.description,
        priority: updated.priority,
        location: updated.location,
        status: updated.status,
        acknowledgedAt: updated.acknowledged_at,
        resolvedAt: updated.resolved_at,
        alertedAt: updated.created_at,
        submittedAt: updated.created_at,
      },
    });
  } catch (error) {
    console.error('Error updating emergency status:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ RESTORE EMERGENCY ALERT ============
router.put('/:id/restore', requireAdminOrStaff, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE emergency_alerts SET deleted_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    res.json({ success: true, message: 'Alert restored successfully', alert: result.rows[0] });
  } catch (error) {
    console.error('Error restoring emergency alert:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE (ARCHIVE) EMERGENCY ALERT ============
router.delete('/:id', requireAdminOrStaff, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE emergency_alerts SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    res.json({ success: true, message: 'Alert archived successfully' });
  } catch (error) {
    console.error('Error deleting emergency alert:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
