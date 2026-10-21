// ============ VIOLATIONS ROUTES ============
// CRUD operations for violations

import express from 'express';
import pool from '../config/db.js';
import { createNotification, broadcastToAdminsAndStaff } from './notifications.js';
import { getHomeownerByLotBlock } from '../utils/helpers.js';
import { violationCreateSchema, violationUpdateSchema, violationReportSchema, validate } from '../utils/validate.js';
import { requireAdminOrStaff, requireAnyAuthenticated, requireHomeowner } from '../middlewares/auth.js';
import { io } from '../socket.js';

const router = express.Router();

// Auto-migrate any existing 'pending_warning' to 'warning'
pool.query("UPDATE violations SET status = 'warning' WHERE status = 'pending_warning'").catch(() => {});

const mapViolation = (v) => ({
  id: v.id,
  referenceNumber: v.reference_number || `V - ${v.id.toString().padStart(2, '0')}`,
  lotNumber: v.lot_number,
  block: v.block,
  residentName: v.full_name || 'Unknown',
  violationType: v.violation_type,
  description: v.description,
  dateIssued: v.date_issued,
  dueDate: v.due_date,
  status: v.status === 'pending_warning' ? 'warning' : v.status,
  fine: v.penalty,
  penalty: v.penalty,
  image: v.image || null,
  payment: v.payment_id ? {
    id: v.payment_id,
    amount: v.payment_amount,
    paymentMethod: v.payment_method || 'Cash',
    paymentDate: v.payment_date,
    status: v.payment_status || 'paid',
    approvedDate: v.payment_approved_date,
    cashTendered: v.cash_tendered,
    changeAmount: v.change_amount
  } : null
});

// ============ GET VIOLATIONS FOR USER ============
router.get('/user/:lotNumber', requireAnyAuthenticated, async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const authUser = req.authUser;

    if (authUser.role === 'homeowner' && authUser.lotNumber !== lotNumber) {
      return res.status(403).json({ error: 'Unauthorized: You can only view your own violations' });
    }

    const result = await pool.query(
      `SELECT v.*, h.lot_number, h.block, h.full_name,
              p.id as payment_id, p.amount as payment_amount, p.payment_method, p.payment_date,
              p.status as payment_status, p.approved_date as payment_approved_date,
              p.cash_tendered, p.change_amount
       FROM violations v
       JOIN homeowners h ON v.homeowner_id = h.id
       LEFT JOIN LATERAL (
         SELECT p.id, p.amount, p.payment_method, p.payment_date, p.status, p.approved_date, p.cash_tendered, p.change_amount
         FROM payment_items pi
         JOIN payments p ON pi.payment_id = p.id
         WHERE pi.item_type = 'violation' AND pi.item_id = v.id
         ORDER BY p.id DESC
         LIMIT 1
       ) p ON true
       WHERE h.lot_number = $1 AND v.deleted_at IS NULL
       ORDER BY v.id DESC`,
      [lotNumber]
    );
    const mapped = result.rows.map(mapViolation);
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching user violations:', error);
    res.status(500).json({ error: 'Failed to fetch violations' });
  }
});

// ============ GET VIOLATION STATISTICS ============
router.get('/statistics', async (req, res) => {
  try {
    const { period } = req.query;
    const now = new Date();
    let startDate;

    switch (period) {
      case 'daily':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'weekly':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 28);
        break;
      case 'monthly':
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 12);
        break;
      case 'yearly':
        startDate = new Date(now);
        startDate.setFullYear(startDate.getFullYear() - 5);
        break;
      default:
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 12);
    }

    let query;
    const periodVal = period || 'monthly';

    if (periodVal === 'daily') {
      query = `SELECT TO_CHAR(date_issued, 'YYYY-MM-DD') as period, COUNT(*) as count FROM violations WHERE date_issued >= $1 AND deleted_at IS NULL GROUP BY TO_CHAR(date_issued, 'YYYY-MM-DD') ORDER BY period`;
    } else if (periodVal === 'weekly') {
      query = `SELECT TO_CHAR(date_issued, 'IYYY-IW') as period, COUNT(*) as count FROM violations WHERE date_issued >= $1 AND deleted_at IS NULL GROUP BY TO_CHAR(date_issued, 'IYYY-IW') ORDER BY period`;
    } else if (periodVal === 'monthly') {
      query = `SELECT TO_CHAR(date_issued, 'YYYY-MM') as period, COUNT(*) as count FROM violations WHERE date_issued >= $1 AND deleted_at IS NULL GROUP BY TO_CHAR(date_issued, 'YYYY-MM') ORDER BY period`;
    } else if (periodVal === 'yearly') {
      query = `SELECT TO_CHAR(date_issued, 'YYYY') as period, COUNT(*) as count FROM violations WHERE date_issued >= $1 AND deleted_at IS NULL GROUP BY TO_CHAR(date_issued, 'YYYY') ORDER BY period`;
    }

    const result = await pool.query(query, [startDate.toISOString().split('T')[0]]);
    const totalResult = await pool.query('SELECT COUNT(*) as total FROM violations WHERE date_issued >= $1 AND deleted_at IS NULL', [startDate.toISOString().split('T')[0]]);

    res.json({
      data: result.rows,
      total: parseInt(totalResult.rows[0].total) || 0,
      period: period || 'monthly'
    });
  } catch (error) {
    console.error('Error fetching violation statistics:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET ALL VIOLATIONS ============
router.get('/', requireAdminOrStaff, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const isArchived = req.query.is_archived === 'true';
    const conditions = [isArchived ? 'v.deleted_at IS NOT NULL' : 'v.deleted_at IS NULL'];
    const values = [];
    let idx = 1;

    if (req.query.block) {
      conditions.push(`h.block = $${idx++}`);
      values.push(req.query.block);
    }
    if (req.query.lotNumber) {
      conditions.push(`h.lot_number = $${idx++}`);
      values.push(req.query.lotNumber);
    }
    if (req.query.type) {
      conditions.push(`v.violation_type = $${idx++}`);
      values.push(req.query.type);
    }
    if (req.query.status) {
      conditions.push(`LOWER(v.status) = LOWER($${idx++})`);
      values.push(req.query.status);
    }
    if (req.query.date) {
      if (req.query.date.length === 7) {
        conditions.push(`TO_CHAR(v.date_issued, 'YYYY-MM') = $${idx++}`);
        values.push(req.query.date);
      } else {
        conditions.push(`v.date_issued = $${idx++}`);
        values.push(req.query.date);
      }
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(h.block) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(v.violation_type) LIKE $${idx++} OR
        LOWER(COALESCE(v.date_issued::text, '')) LIKE $${idx++} OR
        LOWER(COALESCE(v.due_date::text, '')) LIKE $${idx++} OR
        LOWER(COALESCE(v.description, '')) LIKE $${idx++}
      )`);
      values.push(q, q, q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM violations v JOIN homeowners h ON v.homeowner_id = h.id ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT v.id, v.homeowner_id, v.violation_type, v.description, v.date_issued, v.status, v.penalty, v.due_date, v.reference_number, v.image, v.created_at, v.updated_at,
             h.lot_number, h.block, h.full_name,
             p.id as payment_id, p.amount as payment_amount, p.payment_method, p.payment_date,
             p.status as payment_status, p.approved_date as payment_approved_date,
             p.cash_tendered, p.change_amount
      FROM violations v
      JOIN homeowners h ON v.homeowner_id = h.id
      LEFT JOIN LATERAL (
        SELECT p.id, p.amount, p.payment_method, p.payment_date, p.status, p.approved_date, p.cash_tendered, p.change_amount
        FROM payment_items pi
        JOIN payments p ON pi.payment_id = p.id
        WHERE pi.item_type = 'violation' AND pi.item_id = v.id
        ORDER BY p.id DESC
        LIMIT 1
      ) p ON true
      ${whereClause}
      ORDER BY v.id DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    const mapped = result.rows.map(mapViolation);

    res.json({
      data: mapped,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching violations:', error);
    res.status(500).json({ data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } });
  }
});

// ============ CREATE VIOLATION ============
router.post('/', validate(violationCreateSchema), async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can create violations' });
  }
  const { lotNumber, block, residentName, violationType, description, dateIssued, status, penalty, image } = req.validatedBody;

  try {
    const dueDate = dateIssued ? new Date(new Date(dateIssued).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : null;
    const penaltyAmount = penalty || 0;

    const homeowner = await getHomeownerByLotBlock(lotNumber, block, 'active');
    if (!homeowner) {
      return res.status(404).json({ error: 'Homeowner not found for the given lot and block' });
    }

    const result = await pool.query(
      `INSERT INTO violations (homeowner_id, violation_type, description, date_issued, due_date, status, penalty, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [homeowner.id, violationType, description, dateIssued, dueDate, status || 'warning', penaltyAmount, image || null]
    );

    const newViolation = result.rows[0];
    const violationRef = `V - ${newViolation.id.toString().padStart(2, '0')}`;
    await pool.query(`UPDATE violations SET reference_number = $1 WHERE id = $2`, [violationRef, newViolation.id]);

    await createNotification(pool, {
      userId: homeowner.id,
      type: 'violation',
      title: `New Violation: ${violationType || 'Violation'}`,
      message: `Community Policy Notice: An infraction has been verified by Subdivision Security Patrol. Type: ${violationType || 'Violation'}, Description: ${description || 'N/A'}. A 48-hour cure window applies before penalty enforcement.`,
      relatedId: newViolation.id,
      relatedType: 'violation'
    });

    try {
      await broadcastToAdminsAndStaff(pool, {
        type: 'new_violation',
        title: 'New Violation Reported',
        message: `A new violation (${violationType || 'Violation'}) has been reported at Lot ${block || 'N/A'}-${lotNumber || 'N/A'}. (by ${authUser?.username || 'System'})`,
        relatedId: newViolation.id,
        relatedType: 'violation',
        actorName: 'System'
      });
    } catch (notifError) {
      console.error('Failed to create admin/staff notification:', notifError.message);
    }
    
    // Broadcast live update
    if (io) io.emit('dashboard_update');

    const fullViolation = await pool.query('SELECT v.*, h.lot_number, h.block, h.full_name FROM violations v JOIN homeowners h ON v.homeowner_id = h.id WHERE v.id = $1', [newViolation.id]);
    res.json(mapViolation(fullViolation.rows[0]));
  } catch (error) {
    console.error('Error creating violation:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE VIOLATION ============
router.put('/:id', validate(violationUpdateSchema), async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can update violations' });
  }
  const { lotNumber, residentName, violationType, description, dueDate, status, penalty, cashTendered, changeAmount } = req.validatedBody;

  try {
    const currentViolation = await pool.query('SELECT v.*, h.lot_number, h.block, h.full_name FROM violations v JOIN homeowners h ON v.homeowner_id = h.id WHERE v.id = $1 AND v.deleted_at IS NULL', [req.params.id]);
    if (currentViolation.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    const current = currentViolation.rows[0];
    const violationTypeVal = violationType || current.violation_type;
    const descriptionVal = description || current.description;
    const dueDateVal = dueDate || current.due_date;
    const statusVal = status || current.status;
    const penaltyVal = penalty !== undefined && penalty !== '' ? parseFloat(penalty) : current.penalty;

    const result = await pool.query(
      `UPDATE violations SET violation_type = $1, description = $2, status = $3, due_date = $4, penalty = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND deleted_at IS NULL RETURNING *`,
      [violationTypeVal, descriptionVal, statusVal, dueDateVal, penaltyVal, req.params.id]
    );

    const updatedViolationRow = result.rows[0];

    // AUTO-CREATE PAYMENT IF PAID
    if (status === 'paid' && current.status !== 'paid') {
      const cashTenderedVal = cashTendered !== undefined && cashTendered !== null && cashTendered !== '' ? parseFloat(cashTendered) : penaltyVal;
      const changeAmountVal = changeAmount !== undefined && changeAmount !== null && changeAmount !== '' ? parseFloat(changeAmount) : 0;
      const paymentRes = await pool.query(
        `INSERT INTO payments (homeowner_id, amount, payment_method, payment_date, status, approved_date, payment_type, cash_tendered, change_amount)
         VALUES ($1, $2, 'Cash', CURRENT_DATE, 'paid', CURRENT_TIMESTAMP, 'walk_in', $3, $4) RETURNING id`,
        [current.homeowner_id, penaltyVal, cashTenderedVal, changeAmountVal]
      );
      await pool.query(
        'INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied) VALUES ($1, $2, $3, $4)',
        [paymentRes.rows[0].id, 'violation', current.id, penaltyVal]
      );
    }

    const fullViolation = await pool.query(
      `SELECT v.*, h.lot_number, h.block, h.full_name,
              p.id as payment_id, p.amount as payment_amount, p.payment_method, p.payment_date,
              p.status as payment_status, p.approved_date as payment_approved_date,
              p.cash_tendered, p.change_amount
       FROM violations v
       JOIN homeowners h ON v.homeowner_id = h.id
       LEFT JOIN LATERAL (
         SELECT p.id, p.amount, p.payment_method, p.payment_date, p.status, p.approved_date, p.cash_tendered, p.change_amount
         FROM payment_items pi
         JOIN payments p ON pi.payment_id = p.id
         WHERE pi.item_type = 'violation' AND pi.item_id = v.id
         ORDER BY p.id DESC
         LIMIT 1
       ) p ON true
       WHERE v.id = $1`,
      [updatedViolationRow.id]
    );
    const updatedViolation = mapViolation(fullViolation.rows[0]);

    const currentLotNumber = updatedViolation.lotNumber || current.lot_number;
    const currentBlock = updatedViolation.block || current.block;

    const resident = await getHomeownerByLotBlock(currentLotNumber, currentBlock, 'active');
    
    // Broadcast live update
    if (io) io.emit('dashboard_update');

    if (resident) {
      try {
        await createNotification(pool, {
          userId: resident.id,
          type: 'violation_update',
          title: `Violation Status: ${status || updatedViolation.status}`,
          message: `Your violation case status has been updated to: ${status || updatedViolation.status}.`,
          relatedId: updatedViolation.id,
          relatedType: 'violation'
        });
      } catch (notifError) {
        console.error('Failed to create violation update notification:', notifError.message);
      }
    }

    try {
      await broadcastToAdminsAndStaff(pool, {
        type: 'violation_update',
        title: 'Violation Updated',
        message: `Violation ${updatedViolation.referenceNumber || `V - ${updatedViolation.id.toString().padStart(2, '0')}`} for Lot ${currentBlock || 'N/A'}-${currentLotNumber || 'N/A'} status updated to: ${status || updatedViolation.status}. (by ${authUser?.username || 'System'})`,
        relatedId: updatedViolation.id,
        relatedType: 'violation',
        actorName: 'System'
      });
    } catch (notifError) {
      console.error('Failed to create admin/staff notification:', notifError.message);
    }

    res.json(updatedViolation);
  } catch (error) {
    console.error('Error updating violation:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE VIOLATION REPORT (SOFT DELETE OR PERMANENT FROM ARCHIVE) ============
router.delete('/reports/:id', async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can delete reports' });
  }

  try {
    const checkArchived = await pool.query('SELECT id, deleted_at FROM violation_reports WHERE id = $1', [req.params.id]);
    if (checkArchived.rows.length === 0) {
      return res.status(404).json({ error: 'Violation report not found' });
    }

    if (checkArchived.rows[0].deleted_at !== null) {
      await pool.query('DELETE FROM violation_reports WHERE id = $1', [req.params.id]);
      if (io) io.emit('dashboard_update');
      return res.json({ success: true, message: 'Violation report permanently deleted successfully.' });
    }

    const result = await pool.query('UPDATE violation_reports SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1 AND deleted_at IS NULL RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Violation report not found or already removed' });
    }
    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Violation report moved to archive successfully.' });
  } catch (error) {
    console.error('Error deleting violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ RESTORE SOFT DELETED VIOLATION REPORT ============
router.all('/reports/:id/restore', async (req, res) => {
  if (req.method !== 'POST' && req.method !== 'PUT') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can restore reports' });
  }
  try {
    const result = await pool.query('UPDATE violation_reports SET deleted_at = NULL WHERE id = $1 AND deleted_at IS NOT NULL RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Violation report not found in archive' });
    }
    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Violation report restored successfully' });
  } catch (error) {
    console.error('Error restoring violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE VIOLATION (SOFT DELETE OR PERMANENT FROM ARCHIVE) ============
router.delete('/:id', async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can delete violations' });
  }
  try {
    // If already in archive (deleted_at IS NOT NULL), permanently delete
    const checkArchived = await pool.query('SELECT id, deleted_at FROM violations WHERE id = $1', [req.params.id]);
    if (checkArchived.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    if (checkArchived.rows[0].deleted_at !== null) {
      // Clean up any payment_items referencing this violation if any
      await pool.query("DELETE FROM payment_items WHERE item_type = 'violation' AND item_id = $1", [req.params.id]);
      await pool.query('DELETE FROM violations WHERE id = $1', [req.params.id]);
      if (io) io.emit('dashboard_update');
      return res.json({ success: true, message: 'Violation permanently deleted successfully.' });
    }

    // Otherwise soft delete (move to archive)
    const result = await pool.query('UPDATE violations SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1 AND deleted_at IS NULL RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found or already removed' });
    }
    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Violation moved to archive successfully.' });
  } catch (error) {
    console.error('Error deleting violation:', error);
    res.status(500).json({ error: error.message });
  }
});


// ============ RESTORE SOFT DELETED VIOLATION ============
router.all('/:id/restore', async (req, res) => {
  if (req.method !== 'POST' && req.method !== 'PUT') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can restore violations' });
  }
  try {
    const result = await pool.query('UPDATE violations SET deleted_at = NULL WHERE id = $1 AND deleted_at IS NOT NULL RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found in archive' });
    }
    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Violation restored successfully' });
  } catch (error) {
    console.error('Error restoring violation:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ AUTOMATION: MARK OVERDUE VIOLATIONS ============
router.post('/run-overdue', requireAdminOrStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE violations
       SET status = 'overdue', updated_at = CURRENT_TIMESTAMP
       WHERE status IN ('pending', 'pending_warning', 'unpaid')
         AND due_date IS NOT NULL
         AND due_date < CURRENT_DATE
         AND deleted_at IS NULL
       RETURNING id, homeowner_id, violation_type, penalty, due_date, reference_number`
    );

    const updated = result.rows;

    for (const violation of updated) {
      try {
        const resident = await pool.query('SELECT id, lot_number, block, full_name FROM homeowners WHERE id = $1 LIMIT 1', [violation.homeowner_id]);
        if (resident.rows.length > 0) {
          await createNotification(pool, {
            userId: resident.rows[0].id,
            type: 'violation',
            title: 'Violation Overdue',
            message: `Your violation ${violation.reference_number || `V - ${violation.id.toString().padStart(2, '0')}`} for ${violation.violation_type} (₱${violation.penalty}) was due on ${violation.due_date} and is now overdue.`,
            relatedId: violation.id,
            relatedType: 'violation'
          });
        }
      } catch (notifErr) {
        console.error('Overdue violation notification error:', notifErr.message);
      }
    }

    if (updated.length > 0) {
      try {
        await broadcastToAdminsAndStaff(pool, {
          type: 'violation_overdue',
          title: 'Violations Marked Overdue',
          message: `${updated.length} violation(s) have been marked as overdue. (by System)`,
          relatedId: null,
          relatedType: 'violation',
          actorName: 'System'
        });
      } catch (notifError) {
        console.error('Failed to create admin/staff notification:', notifError.message);
      }
    }

    res.json({
      success: true,
      updatedCount: updated.length,
      violations: updated
    });
  } catch (error) {
    console.error('Error running overdue automation for violations:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ POST: HOMEOWNER REPORT VIOLATION ============
// Allows homeowners to submit a violation report for verification by staff/admin.
router.post('/report', requireHomeowner, validate(violationReportSchema), async (req, res) => {
  const authUser = req.jwtUser;
  const { violationType, description, incidentDate, block, lotNumber, image } = req.validatedBody;

  let lot_number = lotNumber;
  let blockVal = block;
  let homeownerId = null;

  if (authUser && authUser.role === 'homeowner') {
    homeownerId = authUser.id || null;
  }

  // Strict Self-Reporting Restriction: Homeowners cannot report their own unit
  if (authUser && String(authUser.block) === String(blockVal) && String(authUser.lotNumber) === String(lot_number)) {
    return res.status(400).json({ error: 'Self-reporting restriction: You cannot file a violation report against your own unit (Block ' + blockVal + ', Lot ' + lot_number + ').' });
  }

  if (!lot_number || !blockVal) {
    return res.status(400).json({ error: 'Target Lot number and block are required' });
  }

  try {
    let offenderName = 'Unknown Resident';
    try {
      const offender = await getHomeownerByLotBlock(lot_number, blockVal, 'active');
      if (offender) {
        offenderName = offender.fullName || offender.username || 'Unknown Resident';
      }
    } catch (err) {
      console.error('Error resolving offender name:', err.message);
    }

    const incidentDateVal = incidentDate || new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `INSERT INTO violation_reports (homeowner_id, lot_number, block, resident_name, violation_type, description, incident_date, status, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [homeownerId, lot_number, blockVal, offenderName, violationType, description || '', incidentDateVal, 'pending', image || null]
    );

    const newReport = result.rows[0];
    const refNumber = `VR - ${String(newReport.id).padStart(2, '0')}`;
    await pool.query(`UPDATE violation_reports SET reference_number = $1 WHERE id = $2`, [refNumber, newReport.id]);
    newReport.reference_number = refNumber;

    await broadcastToAdminsAndStaff(pool, {
      type: 'new_violation_report',
      title: 'New Violation Report',
      message: `A homeowner submitted a violation report: ${violationType}. (at Lot ${blockVal}-${lot_number})`,
      relatedId: newReport.id,
      relatedType: 'violation_report',
      actorName: authUser ? authUser.username : 'Homeowner'
    });

    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Violation report submitted for review', report: newReport, referenceNumber: refNumber });
  } catch (error) {
    console.error('Error creating homeowner violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET VIOLATION REPORTS ============
router.get('/reports', requireAdminOrStaff, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const isArchived = req.query.is_archived === 'true';
    const conditions = [
      "LOWER(COALESCE(vr.status, '')) != 'approved'",
      isArchived ? "vr.deleted_at IS NOT NULL" : "vr.deleted_at IS NULL"
    ];
    const values = [];
    let idx = 1;

    if (req.query.block) {
      conditions.push(`vr.block = $${idx++}`);
      values.push(req.query.block);
    }
    if (req.query.lotNumber) {
      conditions.push(`vr.lot_number = $${idx++}`);
      values.push(req.query.lotNumber);
    }
    if (req.query.type) {
      conditions.push(`vr.violation_type = $${idx++}`);
      values.push(req.query.type);
    }
    if (req.query.status) {
      conditions.push(`LOWER(vr.status) = LOWER($${idx++})`);
      values.push(req.query.status);
    }
    if (req.query.date) {
      if (req.query.date.length === 7) {
        conditions.push(`TO_CHAR(vr.incident_date, 'YYYY-MM') = $${idx++}`);
        values.push(req.query.date);
      } else {
        conditions.push(`vr.incident_date = $${idx++}`);
        values.push(req.query.date);
      }
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(vr.resident_name) LIKE $${idx++} OR
        LOWER(vr.block) LIKE $${idx++} OR
        LOWER(vr.lot_number) LIKE $${idx++} OR
        LOWER(vr.violation_type) LIKE $${idx++} OR
        LOWER(COALESCE(vr.description, '')) LIKE $${idx++}
      )`);
      values.push(q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM violation_reports vr ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT vr.id, vr.reference_number, vr.homeowner_id, vr.lot_number, vr.block, vr.resident_name,
             vr.violation_type, vr.description, vr.incident_date, vr.image, vr.status,
             vr.review_notes, vr.reviewed_by, vr.reviewed_at, vr.created_at, vr.updated_at
      FROM violation_reports vr
      ${whereClause}
      ORDER BY vr.id DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    res.json({
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching violation reports:', error);
    res.status(500).json({ data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } });
  }
});

// ============ APPROVE VIOLATION REPORT ============
router.post('/reports/:id/approve', async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can approve reports' });
  }

   const reviewNotes = (req.body.reviewNotes || '').trim();
   const penalty = parseFloat(req.body.penalty);

    try {
      const reportResult = await pool.query('SELECT * FROM violation_reports WHERE id = $1', [req.params.id]);
      if (reportResult.rows.length === 0) {
        return res.status(404).json({ error: 'Violation report not found' });
      }

     const report = reportResult.rows[0];
     if (report.status !== 'pending') {
       return res.status(400).json({ error: `Report is already ${report.status}` });
     }
     
     // Find the offender (violator)
     const offender = await getHomeownerByLotBlock(report.lot_number, report.block, 'active');
     if (!offender) {
       return res.status(404).json({ error: 'Offender homeowner not found for this block and lot' });
     }

     await pool.query('UPDATE violation_reports SET status = $1, review_notes = $2, reviewed_by = $3, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $4',
       ['approved', reviewNotes, authUser.username, req.params.id]);

     const dateIssued = report.incident_date || new Date().toISOString().split('T')[0];
     const dueDate = new Date(new Date(dateIssued).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

     let penaltyValue = 0;
     if (!isNaN(penalty) && penalty !== null && penalty !== undefined && penalty !== '') {
       penaltyValue = penalty;
     } else {
       const existingCountResult = await pool.query(
         `SELECT COUNT(*) as count FROM violations v
          JOIN homeowners h ON v.homeowner_id = h.id
          WHERE h.lot_number = $1 AND h.block = $2 AND v.violation_type = $3 AND v.deleted_at IS NULL`,
         [report.lot_number, report.block, report.violation_type]
       );
       const existingCount = parseInt(existingCountResult.rows[0].count);
       if (existingCount === 1) {
         penaltyValue = 500;
       } else if (existingCount >= 2) {
         penaltyValue = 1000;
       }
     }

     const initialViolationStatus = penaltyValue === 0 ? 'warning' : 'unpaid';

     const violationResult = await pool.query(
       `INSERT INTO violations (homeowner_id, violation_type, description, date_issued, due_date, status, penalty, image)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
       [offender.id, report.violation_type, report.description || '', dateIssued, dueDate, initialViolationStatus, penaltyValue, report.image || null]
     );

     const newViolation = violationResult.rows[0];
     const violationRef = `V - ${String(newViolation.id).padStart(2, '0')}`;
     await pool.query(`UPDATE violations SET reference_number = $1 WHERE id = $2`, [violationRef, newViolation.id]);
     newViolation.reference_number = violationRef;

    // Notify the reporter
    if (report.homeowner_id) {
      try {
        await createNotification(pool, {
          userId: report.homeowner_id,
          type: 'violation',
          title: `Violation Approved: ${report.violation_type}`,
          message: `Your reported violation (${violationRef}) has been reviewed and approved.`,
          relatedId: newViolation.id,
          relatedType: 'violation'
        });
      } catch (notifError) {
        console.error('Failed to create homeowner notification:', notifError.message);
      }
    }
    
    // Notify the offender
    try {
      await createNotification(pool, {
        userId: offender.id,
        type: 'violation',
        title: `New Violation: ${report.violation_type}`,
        message: `An official violation has been recorded against your property based on a community report. Reference: ${violationRef}. Penalty: ₱${penaltyValue}.`,
        relatedId: newViolation.id,
        relatedType: 'violation'
      });
    } catch (notifError) {
      console.error('Failed to notify offender:', notifError.message);
    }

    if (io) io.emit('dashboard_update');
    res.json({ success: true, report, violation: newViolation, referenceNumber: violationRef });
  } catch (error) {
    console.error('Error approving violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ REJECT VIOLATION REPORT ============
router.post('/reports/:id/reject', async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can reject reports' });
  }

  const reviewNotes = (req.body.reviewNotes || '').trim();
  if (!reviewNotes) {
    return res.status(400).json({ error: 'Review notes are required when rejecting a report' });
  }

  try {
    const reportResult = await pool.query('SELECT * FROM violation_reports WHERE id = $1', [req.params.id]);
    if (reportResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation report not found' });
    }

    const report = reportResult.rows[0];
    if (report.status !== 'pending') {
      return res.status(400).json({ error: `Report is already ${report.status}` });
    }

    await pool.query('UPDATE violation_reports SET status = $1, review_notes = $2, reviewed_by = $3, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $4',
      ['rejected', reviewNotes, authUser.username, req.params.id]);

    if (report.homeowner_id) {
      try {
        await createNotification(pool, {
          userId: report.homeowner_id,
          type: 'violation_report',
          title: `Violation Report Rejected: ${report.violation_type}`,
          message: `Your reported violation (${report.reference_number || `VR - ${report.id}`}) was reviewed and not approved. Reason: ${reviewNotes}`,
          relatedId: report.id,
          relatedType: 'violation_report'
        });
      } catch (notifError) {
        console.error('Failed to create homeowner notification:', notifError.message);
      }
    }

    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Violation report rejected successfully', report });
  } catch (error) {
    console.error('Error rejecting violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
