// ============ BILLS ROUTES ============
// CRUD operations for bills

import express from 'express';
import pool from '../config/db.js';
import { createNotification, broadcastToAdminsAndStaff } from './notifications.js';
import { getHomeownerByLotBlock, logAudit } from '../utils/helpers.js';
import { requireAdminOrStaff, requireAdmin } from '../middlewares/auth.js';
import { assertHomeownerAccess } from '../middlewares/auth.js';
import { billCreateSchema, billUpdateSchema, generateDuesSchema, validate } from '../utils/validate.js';
import { io } from '../socket.js';

const router = express.Router();

const mapBill = (b) => ({
  id: b.id,
  billReference: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
  lotNumber: b.lot_number,
  block: b.block,
  residentName: b.full_name,
  recipientName: b.full_name,
  billType: b.bill_type,
  billingPeriod: b.billing_period || 'N/A',
  amount: parseFloat(b.amount),
  penaltyAmount: parseFloat(b.penalty_amount || 0),
  grandTotal: parseFloat(b.amount || 0) + parseFloat(b.penalty_amount || 0),
  creditBalance: parseFloat(b.credit_balance || 0),
  dateIssued: b.date_issued,
  dueDate: b.due_date,
  status: String(b.status || '').toLowerCase() === 'pending' ? 'unpaid' : (b.status || 'unpaid'),
  datePaid: b.date_paid || null,
  paymentMethod: b.payment_method || null,
  amountPaid: b.amount_paid ? parseFloat(b.amount_paid) : null,
  createdAt: b.created_at || b.date_issued,
  updatedAt: b.updated_at || b.created_at || b.date_issued
});

const mapBillSummary = (b) => ({
  id: b.id,
  billNumber: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
  description: b.bill_type,
  lotNumber: b.lot_number,
  residentName: b.full_name,
  billType: b.bill_type,
  billingPeriod: b.billing_period || 'N/A',
  amount: parseFloat(b.amount),
  penaltyAmount: parseFloat(b.penalty_amount || 0),
  grandTotal: parseFloat(b.amount || 0) + parseFloat(b.penalty_amount || 0),
  dueDate: b.due_date,
  status: String(b.status || '').toLowerCase() === 'pending' ? 'unpaid' : (b.status || 'unpaid'),
  paidDate: b.date_paid || null,
  paymentMethod: b.payment_method || null,
  createdAt: b.created_at || b.date_issued,
  updatedAt: b.updated_at || b.created_at || b.date_issued,
  amountPaid: b.amount_paid ? parseFloat(b.amount_paid) : null
});

// ============ GET ALL BILLS (admin/staff) ============

// ============ OVER-THE-COUNTER CASH ADVANCE CREDIT TOP-UP ============
router.post('/advance-credit', requireAdminOrStaff, async (req, res) => {
  const { homeowner_id, amount } = req.body;
  const numAmount = parseFloat(amount);

  if (!homeowner_id || isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Valid homeowner_id and positive cash amount are required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const hoRes = await client.query('SELECT id, full_name, credit_balance FROM homeowners WHERE id = $1', [homeowner_id]);
    if (hoRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Homeowner not found.' });
    }

    const currentCredit = parseFloat(hoRes.rows[0].credit_balance || 0);
    const newCredit = currentCredit + numAmount;

    await client.query('UPDATE homeowners SET credit_balance = $1 WHERE id = $2', [newCredit, homeowner_id]);

    await client.query(`
      INSERT INTO payments (homeowner_id, amount, payment_date, payment_method, status, payment_type, approved_date)
      VALUES ($1, $2, NOW(), 'Cash', 'paid', 'advance_credit_topup', NOW())
    `, [homeowner_id, numAmount]);

    await client.query(`
      INSERT INTO audit_logs (user_id, user_role, user_name, action, module, status, description, created_at)
      VALUES ($1, $2, $3, 'Advance Credit Cash Top-up', 'Billing', 'success', $4, NOW())
    `, [
      req.authUser?.id || null,
      req.authUser?.role || 'staff',
      req.authUser?.username || 'Staff',
      `Received ₱${numAmount.toFixed(2)} cash advance credit top-up for ${hoRes.rows[0].full_name}. New Credit Balance: ₱${newCredit.toFixed(2)}.`
    ]);

    await client.query('COMMIT');
    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      homeownerId: homeowner_id,
      previousCredit: currentCredit,
      amountAdded: numAmount,
      newCreditBalance: newCredit,
      message: `Successfully credited ₱${numAmount.toFixed(2)} cash advance payment.`
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding advance credit:', err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// ============ SETTLE BILL VIA ADVANCE CREDIT ============
router.post('/:id/pay-advance', async (req, res) => {
  const billId = req.params.id;
  const authUser = req.jwtUser || req.authUser;
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const billRes = await client.query(
      `SELECT b.*, h.id as homeowner_id, h.full_name, h.credit_balance
       FROM bills b
       JOIN homeowners h ON b.homeowner_id = h.id
       WHERE b.id = $1 AND b.deleted_at IS NULL FOR UPDATE`,
      [billId]
    );

    if (billRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Bill not found.' });
    }

    const bill = billRes.rows[0];
    const isAdminOrStaff = ['admin', 'staff'].includes(authUser.role);
    const isOwner = authUser.role === 'homeowner' && String(authUser.id) === String(bill.homeowner_id);
    if (!isAdminOrStaff && !isOwner) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Forbidden: You can only settle your own bills.' });
    }

    if (bill.status === 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'This bill is already paid.' });
    }

    const baseAmount = parseFloat(bill.amount || 0);
    const penaltyAmount = parseFloat(bill.penalty_amount || 0);
    const grandTotal = baseAmount + penaltyAmount;
    const currentCredit = parseFloat(bill.credit_balance || 0);

    if (currentCredit < grandTotal) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Insufficient Advance Credit balance. Required: ₱${grandTotal.toFixed(2)}, Available: ₱${currentCredit.toFixed(2)}.`
      });
    }

    const newCredit = currentCredit - grandTotal;

    // Deduct from homeowner's credit balance
    await client.query('UPDATE homeowners SET credit_balance = $1 WHERE id = $2', [newCredit, bill.homeowner_id]);

    // Mark bill as paid via Advance Credit
    await client.query(
      `UPDATE bills
       SET status = 'paid',
           payment_method = 'Advance Credit',
           amount_paid = $1,
           date_paid = NOW(),
           updated_at = NOW()
       WHERE id = $2`,
      [grandTotal, billId]
    );

    // Record in payments table
    const payRes = await client.query(
      `INSERT INTO payments (homeowner_id, amount, payment_date, payment_method, status, payment_type, approved_date)
       VALUES ($1, $2, NOW(), 'Advance Credit', 'paid', 'advance_credit_settlement', NOW())
       RETURNING id`,
      [bill.homeowner_id, grandTotal]
    );
    const paymentId = payRes.rows[0].id;

    // Record in payment items
    await client.query(
      `INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied)
       VALUES ($1, 'bill', $2, $3)`,
      [paymentId, billId, grandTotal]
    );

    // Audit log
    await client.query(
      `INSERT INTO audit_logs (user_id, user_role, user_name, action, module, status, description, created_at)
       VALUES ($1, $2, $3, 'Advance Credit Bill Settlement', 'Billing', 'success', $4, NOW())`,
      [
        req.authUser?.id || null,
        req.authUser?.role || 'staff',
        req.authUser?.username || 'Staff',
        `Settled bill ${bill.bill_reference || billId} (₱${grandTotal.toFixed(2)}) using Advance Credit for ${bill.full_name}. Remaining balance: ₱${newCredit.toFixed(2)}.`
      ]
    );

    // Notify homeowner
    await client.query(
      `INSERT INTO notifications (user_id, title, message, type, related_id, related_type, status, created_at, user_type)
       VALUES ($1, 'Bill Settled via Advance Credit', $2, 'BILL_PAID', $3, 'bill', 'unread', NOW(), 'homeowner')`,
      [
        bill.homeowner_id,
        `Your bill ${bill.bill_reference || billId} amounting to ₱${grandTotal.toFixed(2)} has been successfully settled using your Advance Credit balance. Remaining credit: ₱${newCredit.toFixed(2)}.`,
        billId
      ]
    );

    await client.query('COMMIT');
    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: `Bill successfully settled using Advance Credit.`,
      grandTotal,
      remainingCredit: newCredit
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error settling bill via advance credit:', err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const isArchived = req.query.is_archived === 'true';
    const conditions = [isArchived ? 'b.deleted_at IS NOT NULL' : 'b.deleted_at IS NULL'];
    const values = [];
    let idx = 1;
    const authUser = req.jwtUser || req.authUser;
    if (authUser?.role === 'homeowner') {
      conditions.push(`b.homeowner_id = $${idx++}`);
      values.push(authUser.id);
    } else if (!['admin', 'staff'].includes(authUser?.role)) {
      return res.status(403).json({ error: 'Not authorized to view bills' });
    }

    if (req.query.block) {
      conditions.push(`h.block = $${idx++}`);
      values.push(req.query.block);
    }
    if (req.query.lotNumber) {
      conditions.push(`h.lot_number = $${idx++}`);
      values.push(req.query.lotNumber);
    }
    if (req.query.type) {
      conditions.push(`b.bill_type = $${idx++}`);
      values.push(req.query.type);
    }
    if (req.query.status) {
      if (String(req.query.status).toLowerCase() === 'unpaid') {
        conditions.push(`LOWER(b.status) IN ('unpaid', 'pending')`);
      } else {
        conditions.push(`LOWER(b.status) = LOWER($${idx++})`);
        values.push(req.query.status);
      }
    }
    if (req.query.date) {
      if (req.query.date.length === 7) {
        // YYYY-MM format from month picker: check both date_issued month and billing_period
        conditions.push(`(TO_CHAR(b.date_issued, 'YYYY-MM') = $${idx} OR b.billing_period = $${idx})`);
        idx++;
        values.push(req.query.date);
      } else {
        conditions.push(`b.date_issued = $${idx++}`);
        values.push(req.query.date);
      }
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(h.block) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(b.bill_type) LIKE $${idx++} OR
        LOWER(COALESCE(b.date_issued::text, '')) LIKE $${idx++} OR
        LOWER(COALESCE(b.due_date::text, '')) LIKE $${idx++} OR
        LOWER(COALESCE(b.billing_period, '')) LIKE $${idx++} OR
        LOWER(COALESCE(b.bill_reference, '')) LIKE $${idx++}
      )`);
      values.push(q, q, q, q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `
      SELECT
        COUNT(*)::int as count,
        COUNT(*) FILTER (WHERE LOWER(b.status) IN ('paid', 'approved'))::int as paid_count,
        COUNT(*) FILTER (WHERE LOWER(b.status) NOT IN ('paid', 'approved'))::int as unpaid_count,
        COUNT(*) FILTER (WHERE LOWER(b.status) = 'overdue')::int as overdue_count,
        COALESCE(SUM(CASE WHEN LOWER(b.status) IN ('paid', 'approved') THEN COALESCE(b.amount_paid, b.amount + COALESCE(b.penalty_amount, 0)) ELSE 0 END), 0) as collected_total,
        COALESCE(SUM(CASE WHEN LOWER(b.status) NOT IN ('paid', 'approved') THEN (b.amount + COALESCE(b.penalty_amount, 0)) ELSE 0 END), 0) as outstanding_total,
        COALESCE(SUM(CASE WHEN LOWER(b.status) = 'overdue' THEN (b.amount + COALESCE(b.penalty_amount, 0)) ELSE 0 END), 0) as overdue_total
      FROM bills b
      JOIN homeowners h ON b.homeowner_id = h.id
      ${whereClause}
    `;
    const countResult = await pool.query(countSql, values);
    const statsRow = countResult.rows[0] || {};
    const total = parseInt(statsRow.count || 0, 10);
    const paidCount = parseInt(statsRow.paid_count || 0, 10);
    const unpaidCount = parseInt(statsRow.unpaid_count || 0, 10);
    const overdueCount = parseInt(statsRow.overdue_count || 0, 10);
    const collectedTotal = parseFloat(statsRow.collected_total || 0);
    const outstandingTotal = parseFloat(statsRow.outstanding_total || 0);
    const overdueTotal = parseFloat(statsRow.overdue_total || 0);
    const collectionRate = total > 0 ? Math.round((paidCount / total) * 100) : 0;

    const dataSql = `
      SELECT b.*, h.lot_number, h.block, h.full_name, h.credit_balance
      FROM bills b
      JOIN homeowners h ON b.homeowner_id = h.id
      ${whereClause}
      ORDER BY b.id DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);

    const mapped = result.rows.map(mapBill);

    res.json({
      data: mapped,
      summary: {
        total,
        paidCount,
        unpaidCount,
        overdueCount,
        collectedTotal,
        outstandingTotal,
        overdueTotal,
        collectionRate
      },
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching bills:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET BILLS FOR SPECIFIC USER (by lot_number) ============
router.get('/user/:lotNumber', async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const accessError = await assertHomeownerAccess(req, res, lotNumber);
    if (accessError) return accessError;

    const authUser = req.jwtUser || req.authUser;
    let queryWhere = '';
    let queryParams = [];

    if (authUser && authUser.role === 'homeowner') {
      queryWhere = 'b.homeowner_id = $1';
      queryParams = [authUser.id];
    } else {
      queryWhere = '(h.lot_number = $1 OR h.lot_number = ltrim($1, \'0\') OR ltrim(h.lot_number, \'0\') = $1 OR b.homeowner_id::text = $1 OR CAST(h.id AS text) = $1)';
      queryParams = [lotNumber];
    }

    const result = await pool.query(
      `SELECT b.*, h.lot_number, h.block, h.full_name, h.credit_balance,
              p.id as payment_id, p.amount as payment_amount, p.payment_method as p_payment_method, p.payment_date,
              p.status as payment_status, p.approved_date as payment_approved_date,
              p.cash_tendered as p_cash_tendered, p.change_amount as p_change_amount,
              p.paymongo_reference_number, p.paymongo_fee_amount as fee_amount, p.paymongo_payment_id
       FROM bills b
       JOIN homeowners h ON b.homeowner_id = h.id
       LEFT JOIN LATERAL (
         SELECT p.id, p.amount, p.payment_method, p.payment_date, p.status, p.approved_date,
                p.cash_tendered, p.change_amount, p.paymongo_reference_number, p.paymongo_fee_amount, p.paymongo_payment_id
         FROM payment_items pi
         JOIN payments p ON pi.payment_id = p.id
         WHERE pi.item_type = 'bill' AND pi.item_id = b.id
         ORDER BY p.id DESC
         LIMIT 1
       ) p ON true
       WHERE ${queryWhere}
         AND b.deleted_at IS NULL
       ORDER BY b.due_date DESC`,
       queryParams
     );
    const mapped = result.rows.map(b => ({
      id: b.id,
      billNumber: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
      billReference: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
      description: b.bill_type,
      lotNumber: b.lot_number,
      block: b.block,
      residentName: b.full_name,
      billType: b.bill_type,
      billingPeriod: b.billing_period || 'N/A',
      amount: parseFloat(b.amount),
      penaltyAmount: parseFloat(b.penalty_amount || 0),
      grandTotal: parseFloat(b.amount || 0) + parseFloat(b.penalty_amount || 0),
      creditBalance: parseFloat(b.credit_balance || 0),
      dueDate: b.due_date,
      dateIssued: b.date_issued,
      status: String(b.status || '').toLowerCase() === 'pending' ? 'unpaid' : (b.status || 'unpaid'),
      paidDate: b.date_paid || b.payment_date || null,
      paymentMethod: b.payment_method || b.p_payment_method || null,
      amountPaid: b.amount_paid ? parseFloat(b.amount_paid) : (b.payment_amount ? parseFloat(b.payment_amount) : null),
      payment: b.payment_id ? {
        id: b.payment_id,
        amount: parseFloat(b.payment_amount || b.amount),
        paymentMethod: b.p_payment_method || b.payment_method || 'Cash',
        paymentDate: b.payment_date || b.date_paid,
        status: b.payment_status || 'paid',
        approvedDate: b.payment_approved_date,
        cashTendered: b.p_cash_tendered,
        changeAmount: b.p_change_amount,
        paymongoReferenceNumber: b.paymongo_reference_number,
        feeAmount: b.fee_amount,
        paymongoPaymentId: b.paymongo_payment_id,
        residentName: b.full_name,
        block: b.block,
        lotNumber: b.lot_number,
        billType: b.bill_type,
        billReference: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`
      } : null
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching user bills:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET UNPAID BILLS FOR USER ============
router.get('/user/:lotNumber/unpaid', async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const accessError = await assertHomeownerAccess(req, res, lotNumber);
    if (accessError) return accessError;

    const authUser = req.jwtUser || req.authUser;
    let queryWhere = '';
    let queryParams = [];

    if (authUser && authUser.role === 'homeowner') {
      queryWhere = 'b.homeowner_id = $1';
      queryParams = [authUser.id];
    } else {
      queryWhere = 'h.lot_number = $1';
      queryParams = [lotNumber];
    }

    const result = await pool.query(
      `SELECT b.*, h.lot_number, h.block, h.full_name, h.credit_balance
       FROM bills b
       JOIN homeowners h ON b.homeowner_id = h.id
       WHERE ${queryWhere} AND LOWER(b.status) IN ('unpaid', 'overdue', 'pending') AND b.deleted_at IS NULL
         AND (b.bill_type IS NULL OR (b.bill_type::text NOT ILIKE '%violation%' AND b.bill_type::text NOT ILIKE '%penalty%' AND b.bill_type::text NOT ILIKE '%fine%'))
       ORDER BY b.due_date ASC`,
      queryParams
    );
    const mapped = result.rows.map(b => ({
      id: b.id,
      billNumber: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
      billReference: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
      description: b.bill_type,
      lotNumber: b.lot_number,
      block: b.block,
      residentName: b.full_name,
      billType: b.bill_type,
      billingPeriod: b.billing_period || 'N/A',
      amount: parseFloat(b.amount),
      penaltyAmount: parseFloat(b.penalty_amount || 0),
      grandTotal: parseFloat(b.amount || 0) + parseFloat(b.penalty_amount || 0),
      creditBalance: parseFloat(b.credit_balance || 0),
      dueDate: b.due_date,
      status: String(b.status || '').toLowerCase() === 'pending' ? 'unpaid' : (b.status || 'unpaid'),
      paidDate: b.date_paid || null,
      paymentMethod: b.payment_method || null,
      amountPaid: b.amount_paid ? parseFloat(b.amount_paid) : null
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching unpaid bills:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CHECK DUPLICATE BILL ============
router.get('/check-duplicate', requireAdminOrStaff, async (req, res) => {
  try {
    const { lotNumber, block, billType, billingPeriod } = req.query;
    if (!billType || !billingPeriod) {
      return res.status(400).json({ error: 'billType and billingPeriod are required' });
    }

    if (!lotNumber) {
      const countQuery = `SELECT COUNT(*) as count FROM bills WHERE bill_type = $1 AND billing_period = $2 AND deleted_at IS NULL`;
      const countParams = [billType, billingPeriod];
      let countParamIdx = 3;

      if (block && block !== 'ALL') {
        const homeownerQuery = `SELECT id FROM homeowners WHERE block = $${countParamIdx++} AND status = 'active'`;
        const homeownerResult = await pool.query(homeownerQuery, [block]);
        const homeownerIds = homeownerResult.rows.map(r => r.id);

        if (homeownerIds.length === 0) {
          return res.json({ count: 0 });
        }

        const countResult = await pool.query(
          `${countQuery} AND homeowner_id = ANY($${countParamIdx++})`,
          [...countParams, homeownerIds]
        );
        return res.json({ count: parseInt(countResult.rows[0].count) });
      }

      const countResult = await pool.query(countQuery, countParams);
      return res.json({ count: parseInt(countResult.rows[0].count) });
    }

    if (!block) {
      return res.status(400).json({ error: 'block is required when lotNumber is provided' });
    }

    const homeowner = await getHomeownerByLotBlock(lotNumber, block, 'active');
    if (!homeowner) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }

    const existing = await pool.query(
      `SELECT id, bill_reference, amount, due_date, status FROM bills WHERE homeowner_id = $1 AND bill_type = $2 AND billing_period = $3 AND deleted_at IS NULL`,
      [homeowner.id, billType, billingPeriod]
    );

    res.json({
      exists: existing.rows.length > 0,
      bill: existing.rows[0] || null
    });
  } catch (error) {
    console.error('Error checking duplicate bill:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CREATE BILL ============
router.post('/', requireAdminOrStaff, validate(billCreateSchema), async (req, res) => {
  const { lot_number, block, resident_name, bill_type, amount, due_date, dueDate, date_issued, dateIssued, status, billing_period,
        lotNumber, residentName, billType, billingPeriod } = req.validatedBody;

  const normalizedLotNumber = lot_number || lotNumber;
  const normalizedBlock = block;
  const normalizedResidentName = resident_name || residentName;
  const normalizedBillType = bill_type || billType;
  const normalizedDueDate = due_date || dueDate;
  const normalizedDateIssued = date_issued || dateIssued;
  const normalizedBillingPeriod = billing_period || billingPeriod || null;

  const normalizeDate = (value) => {
    if (!value) return null;
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
  };

  const toBillingPeriod = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  try {
    if (!normalizedLotNumber) {
      return res.status(400).json({ error: 'Lot number is required' });
    }
    if (!normalizedBlock) {
      return res.status(400).json({ error: 'Block is required' });
    }
    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }

    const homeowner = await getHomeownerByLotBlock(normalizedLotNumber, normalizedBlock, 'active');
    if (!homeowner) {
      return res.status(404).json({ error: 'Homeowner not found for the given lot and block' });
    }

    const dateIssuedValue = normalizeDate(normalizedDateIssued);
    const dueDateValue = normalizeDate(normalizedDueDate);
    const billingPeriodValue = toBillingPeriod(normalizedBillingPeriod || normalizedDateIssued);

    const duplicateCheck = await pool.query(
      `SELECT id, bill_reference FROM bills WHERE homeowner_id = $1 AND bill_type = $2 AND billing_period = $3 AND deleted_at IS NULL`,
      [homeowner.id, normalizedBillType, billingPeriodValue]
    );
    if (duplicateCheck.rows.length > 0) {
      const existingRef = duplicateCheck.rows[0].bill_reference || `B - ${duplicateCheck.rows[0].id}`;
      return res.status(409).json({
        error: `Duplicate bill detected: A ${normalizedBillType} bill for ${billingPeriodValue} already exists for this homeowner (Ref: ${existingRef}).`
      });
    }

    const result = await pool.query(
      `INSERT INTO bills (homeowner_id, bill_type, billing_period, amount, date_issued, due_date, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE), $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) RETURNING *`,
       [homeowner.id, normalizedBillType, billingPeriodValue, amount, dateIssuedValue, dueDateValue, status || 'unpaid']
    );

    const newBill = result.rows[0];
    const billRef = `B - ${String(newBill.id).padStart(2, '0')}`;
    await pool.query(`UPDATE bills SET bill_reference = $1 WHERE id = $2`, [billRef, newBill.id]);
    newBill.bill_reference = billRef;

    await createNotification(pool, {
      userId: homeowner.id,
      type: 'bill',
      title: `New Bill: ${normalizedBillType || 'Bill'}`,
      message: `A new bill of ₱${amount} has been issued for ${billingPeriodValue || 'this period'}. Due date: ${normalizedDueDate || 'not set'}.`,
      relatedId: newBill.id,
      relatedType: 'bill'
    });

    if (io) io.emit('dashboard_update');
    res.status(201).json({
      success: true,
      message: 'Bill created successfully',
      bill: newBill
    });
  } catch (error) {
    console.error('Error creating bill:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GENERATE MONTHLY DUES ============
router.post('/generate-dues', requireAdminOrStaff, validate(generateDuesSchema), async (req, res) => {
  const { billingPeriod, dueDate, amount, billType, block, idempotencyKey } = req.validatedBody;

  if (!billingPeriod || !dueDate || amount == null || amount === '') {
    return res.status(400).json({ error: 'billingPeriod, dueDate, and amount are required' });
  }

  const numericAmount = parseFloat(amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const generationKey = idempotencyKey || `${billingPeriod}:${billType || 'Monthly Dues'}:${block && block !== 'ALL' ? block : 'ALL'}`;
    const actor = req.authUser?.username || 'System';

    let homeownersQuery = `SELECT id, lot_number, block, full_name, COALESCE(credit_balance, 0) as credit_balance FROM homeowners WHERE status = 'active'`;
    const queryParams = [];
    let paramIdx = 1;

    if (block && block !== 'ALL') {
      homeownersQuery += ` AND block = $${paramIdx++}`;
      queryParams.push(block);
    }
    homeownersQuery += ` ORDER BY id FOR UPDATE`;

    const homeowners = await client.query(homeownersQuery, queryParams);

    if (homeowners.rows.length === 0) {
      await client.query('COMMIT');
      return res.status(404).json({ error: block ? `No active homeowners found in Block ${block}` : 'No active homeowners found' });
    }

    const finalBillType = billType || 'Monthly Dues';
    const inserted = [];
    const skipped = [];
    let autoSettledCount = 0;

    if (homeowners.rows.length > 0) {
      const existingBills = await client.query(
        `SELECT homeowner_id FROM bills WHERE billing_period = $1 AND bill_type = $2 AND deleted_at IS NULL AND homeowner_id = ANY($3)`,
        [billingPeriod, finalBillType, homeowners.rows.map(h => h.id)]
      );
      const existingHomeownerSet = new Set(existingBills.rows.map(r => r.homeowner_id));

      for (const h of homeowners.rows) {
        if (existingHomeownerSet.has(h.id)) {
          skipped.push(h.lot_number);
        }
      }

      const toInsert = homeowners.rows.filter(h => !existingHomeownerSet.has(h.id));
      if (toInsert.length > 0) {
        const values = [];
        const args = [];
        let argIdx = 1;
        for (const h of toInsert) {
          values.push(
            `($${argIdx++}, $${argIdx++}, $${argIdx++}, $${argIdx++}, CURRENT_DATE, $${argIdx++}, 'unpaid', $${argIdx++}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
          );
          args.push(
            h.id,
            finalBillType,
            billingPeriod,
            numericAmount,
            dueDate,
            generationKey
          );
        }
        const batchSql = `
          INSERT INTO bills (homeowner_id, bill_type, billing_period, amount, date_issued, due_date, status, generation_key, created_at, updated_at)
          VALUES ${values.join(', ')}
          RETURNING id, homeowner_id, bill_type, billing_period, amount, due_date
        `;
        const batchResult = await client.query(batchSql, args);
        
        // Update references and auto-offset Advance Credit Wallet if homeowner has sufficient credit_balance
        for (const row of batchResult.rows) {
          const billRef = `B - ${String(row.id).padStart(2, '0')}`;
          const h = toInsert.find(th => th.id === row.homeowner_id);
          const currentCredit = parseFloat(h?.credit_balance || 0);
          let wasAutoSettled = false;

          if (currentCredit >= numericAmount) {
            const newCredit = currentCredit - numericAmount;
            h.credit_balance = newCredit;
            await client.query(`UPDATE homeowners SET credit_balance = $1 WHERE id = $2`, [newCredit, h.id]);
            await client.query(
              `UPDATE bills
               SET bill_reference = $1,
                   status = 'paid',
                   payment_method = 'Advance Credit',
                   amount_paid = $2,
                   date_paid = NOW(),
                   updated_at = NOW()
               WHERE id = $3`,
              [billRef, numericAmount, row.id]
            );
            const payRes = await client.query(
              `INSERT INTO payments (homeowner_id, amount, payment_date, payment_method, status, payment_type, approved_date)
               VALUES ($1, $2, NOW(), 'Advance Credit', 'paid', 'advance_credit_settlement', NOW())
               RETURNING id`,
              [h.id, numericAmount]
            );
            await client.query(
              `INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied)
               VALUES ($1, 'bill', $2, $3)`,
              [payRes.rows[0].id, row.id, numericAmount]
            );
            wasAutoSettled = true;
            autoSettledCount++;
          } else {
            await client.query(`UPDATE bills SET bill_reference = $1 WHERE id = $2`, [billRef, row.id]);
          }

          row.bill_reference = billRef;
          inserted.push({
            ...row,
            lot_number: h.lot_number,
            block: h.block,
            full_name: h.full_name,
            autoSettled: wasAutoSettled,
            remainingCredit: parseFloat(h.credit_balance || 0)
          });
        }
      }
    }

    await client.query('COMMIT');

    if (inserted.length > 0) {
      try {
        await broadcastToAdminsAndStaff(pool, {
          type: 'new_bill',
          title: 'Monthly Dues Generated',
          message: `${inserted.length} ${finalBillType} bill(s) generated for ${billingPeriod}${block && block !== 'ALL' ? ` Block ${block}` : ''}${autoSettledCount > 0 ? ` (${autoSettledCount} auto-settled via Advance Credit)` : ''}. (by ${actor})`,
          relatedId: null,
          relatedType: 'bill',
          actorName: actor,
        });
      } catch (notifError) {
        console.error('Broadcast notification error:', notifError.message);
      }

      const BATCH_SIZE = 50;
      for (let i = 0; i < inserted.length; i += BATCH_SIZE) {
        const batch = inserted.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(
          batch.map(async (bill) => {
            try {
              const resident = await getHomeownerByLotBlock(bill.lot_number, bill.block, 'active');
              if (resident) {
                await createNotification(pool, {
                  userId: resident.id,
                  type: bill.autoSettled ? 'BILL_PAID' : 'bill',
                  title: bill.autoSettled ? `Bill Auto-Settled: ${bill.bill_type}` : `New Bill: ${bill.bill_type}`,
                  message: bill.autoSettled
                    ? `Your ${bill.bill_type} (${bill.bill_reference}) of ₱${numericAmount.toFixed(2)} for ${billingPeriod} was automatically settled using your Advance Credit Wallet. Remaining credit: ₱${bill.remainingCredit.toFixed(2)}.`
                    : `A new ${bill.bill_type} of ₱${numericAmount.toFixed(2)} has been issued for ${billingPeriod}. Due: ${dueDate}. Ref: ${bill.bill_reference}`,
                  relatedId: bill.id,
                  relatedType: 'bill',
                });
              }
            } catch (err) {
              console.error(`Notification error for lot ${bill.lot_number}:`, err.message);
            }
          })
        );
      }
    }

    try {
      await logAudit({
        userName: actor,
        userRole: req.authUser?.role || 'system',
        action: 'Generate Monthly Dues',
        module: 'Billing',
        description: `Generated ${inserted.length} bills for ${billingPeriod}${block && block !== 'ALL' ? ` Block ${block}` : ''} (${autoSettledCount} auto-settled via Advance Credit). Skipped ${skipped.length}.`,
      });
    } catch (auditError) {
      console.error('Audit log error:', auditError.message);
    }

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      generated: inserted.length,
      autoSettled: autoSettledCount,
      skipped: skipped.length,
      skippedLots: skipped,
      message: `Generated ${inserted.length} bill(s) for ${billingPeriod}${block && block !== 'ALL' ? ` in Block ${block}` : ''}${autoSettledCount > 0 ? ` (${autoSettledCount} auto-settled via Advance Credit)` : ''}.`,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error generating bills:', error);
    res.status(500).json({ error: 'Database error: ' + error.message });
  } finally {
    client.release();
  }
});

// ============ UPDATE BILL ============
router.put('/:id', requireAdminOrStaff, validate(billUpdateSchema), async (req, res) => {
  const { lot_number, block, resident_name, bill_type, amount, due_date, dueDate, date_issued, dateIssued, status, billingPeriod, billing_period, cash_tendered, change_amount } = req.validatedBody;

  try {
    const current = await pool.query('SELECT b.*, h.lot_number, h.block, h.full_name FROM bills b JOIN homeowners h ON b.homeowner_id = h.id WHERE b.id = $1 AND b.deleted_at IS NULL', [req.params.id]);
    if (current.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const currentBill = current.rows[0];
    const targetHomeownerId = currentBill.homeowner_id;

    if (lot_number || block) {
      const resident = await getHomeownerByLotBlock(lot_number || currentBill.lot_number, block || currentBill.block, 'active');
      if (!resident) {
        return res.status(404).json({ error: 'Homeowner not found for the given lot and block' });
      }
    }

    const normalizedDueDate = due_date || dueDate;
    const normalizedDateIssued = date_issued || dateIssued;
    const result = await pool.query(
      `UPDATE bills SET bill_type = $1, amount = $2, date_issued = $3, due_date = $4, status = $5, billing_period = COALESCE($6, billing_period), updated_at = CURRENT_TIMESTAMP WHERE id = $7 AND deleted_at IS NULL RETURNING *`,
      [bill_type || currentBill.bill_type, amount || currentBill.amount, normalizedDateIssued || currentBill.date_issued, normalizedDueDate || currentBill.due_date, status || currentBill.status, billing_period || billingPeriod || null, req.params.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found' });
    }
    
    const updatedBillRow = result.rows[0];

    if (status === 'paid' && currentBill.status !== 'paid') {
      if (cash_tendered == null || change_amount == null) {
        return res.status(400).json({ error: 'Cash tendered and change amount are required when marking a bill as paid' });
      }
      const totalCharged = parseFloat(updatedBillRow.amount || 0) + parseFloat(updatedBillRow.penalty_amount || 0);
      const existingPayment = await pool.query(
        `SELECT p.id FROM payments p JOIN payment_items pi ON p.id = pi.payment_id WHERE pi.item_type = 'bill' AND pi.item_id = $1 AND p.status = 'paid' LIMIT 1`,
        [updatedBillRow.id]
      );
      if (existingPayment.rows.length === 0) {
        const payRes = await pool.query(
          `INSERT INTO payments (homeowner_id, amount, payment_date, payment_method, status, payment_type, approved_date, cash_tendered, change_amount) VALUES ($1, $2, CURRENT_TIMESTAMP, 'Cash', 'paid', 'cash_payment', CURRENT_TIMESTAMP, $3, $4) RETURNING id`,
          [targetHomeownerId, totalCharged, cash_tendered, change_amount]
        );
        const paymentId = payRes.rows[0].id;
        await pool.query(
          `INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied) VALUES ($1, 'bill', $2, $3)`,
          [paymentId, updatedBillRow.id, totalCharged]
        );
      }
      await pool.query(
        `UPDATE bills SET payment_method = 'Cash', amount_paid = $4, date_paid = CURRENT_TIMESTAMP, cash_tendered = $2, change_amount = $3 WHERE id = $1`,
        [updatedBillRow.id, cash_tendered, change_amount, totalCharged]
      );
    }

    const fullBill = await pool.query('SELECT b.*, h.lot_number, h.block, h.full_name FROM bills b JOIN homeowners h ON b.homeowner_id = h.id WHERE b.id = $1', [updatedBillRow.id]);
    const updatedBill = mapBill(fullBill.rows[0]);

    const targetLot = lot_number || currentBill.lot_number;
    const targetBlock = block || currentBill.block;
    const resident = await getHomeownerByLotBlock(targetLot, targetBlock, 'active');
    
    if (resident) {
      try {
        await createNotification(pool, {
          userId: resident.id,
          type: 'bill_update',
          title: `Bill Updated: ${updatedBill.billReference || `B - ${updatedBill.id.toString().padStart(2, '0')}`}`,
          message: `Your bill has been updated. New status: ${status || updatedBill.status}, Amount: ₱${amount || updatedBill.amount}.`,
          relatedId: updatedBill.id,
          relatedType: 'bill'
        });
      } catch (notifError) {
        console.error('Failed to create bill update notification:', notifError.message);
      }
    }

    try {
      await broadcastToAdminsAndStaff(pool, {
        type: 'bill_update',
        title: 'Bill Updated',
        message: `Bill ${updatedBill.billReference || `B - ${updatedBill.id.toString().padStart(2, '0')}`} for Lot ${updatedBill.block || 'N/A'}-${updatedBill.lotNumber || 'N/A'} has been updated. New status: ${status || updatedBill.status}. (by ${req.authUser?.username || 'System'})`,
        relatedId: updatedBill.id,
        relatedType: 'bill',
        actorName: req.authUser?.username || 'System'
      });
    } catch (notifError) {
      console.error('Failed to create admin/staff notification:', notifError.message);
    }

    if (io) io.emit('dashboard_update');
    
    res.json(updatedBill);
  } catch (error) {
    console.error('Error updating bill:', error);
    res.status(500).json({ error: error.message });
  }
});

// Batch overdue delete endpoint decommissioned for financial audit compliance

// ============ DELETE BILL (SOFT DELETE OR PERMANENT FROM ARCHIVE) ============
router.delete('/:id', requireAdminOrStaff, async (req, res) => {
  try {
    const checkArchived = await pool.query('SELECT id, deleted_at FROM bills WHERE id = $1', [req.params.id]);
    if (checkArchived.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    if (checkArchived.rows[0].deleted_at !== null) {
      // Clean up payment_items referencing this bill
      await pool.query("DELETE FROM payment_items WHERE item_type = 'bill' AND item_id = $1", [req.params.id]);
      await pool.query('DELETE FROM bills WHERE id = $1', [req.params.id]);
      if (io) io.emit('dashboard_update');
      return res.json({ success: true, message: 'Bill permanently deleted successfully.' });
    }

    const result = await pool.query('UPDATE bills SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1 AND deleted_at IS NULL RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found or already removed' });
    }
    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Bill moved to archive successfully.' });
  } catch (error) {
    console.error('Error deleting bill:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ RESTORE SOFT DELETED BILL ============
router.all('/:id/restore', requireAdminOrStaff, async (req, res) => {
  if (req.method !== 'POST' && req.method !== 'PUT') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const result = await pool.query('UPDATE bills SET deleted_at = NULL WHERE id = $1 AND deleted_at IS NOT NULL RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found in archive' });
    }
    res.json({ success: true, message: 'Bill restored successfully' });
  } catch (error) {
    console.error('Error restoring bill:', error);
    res.status(500).json({ error: error.message });
  }
});

// Batch wipeout endpoint decommissioned for financial audit compliance

// ============ WAIVE LATE PENALTY (ADMIN ONLY) ============
router.post('/:id/waive-penalty', requireAdmin, async (req, res) => {
  const billId = req.params.id;
  try {
    const billRes = await pool.query(
      `SELECT b.*, h.full_name, h.block, h.lot_number
       FROM bills b
       JOIN homeowners h ON b.homeowner_id = h.id
       WHERE b.id = $1 AND b.deleted_at IS NULL`,
      [billId]
    );
    if (billRes.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found.' });
    }
    const bill = billRes.rows[0];
    const currentPenalty = parseFloat(bill.penalty_amount || 0);
    if (currentPenalty <= 0) {
      return res.status(400).json({ error: 'This bill does not have an active late penalty to waive.' });
    }

    const updatedRes = await pool.query(
      `UPDATE bills SET penalty_amount = 0, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
      [billId]
    );
    const updatedRow = { ...updatedRes.rows[0], full_name: bill.full_name, block: bill.block, lot_number: bill.lot_number };

    try {
      await logAudit({
        userId: req.authUser?.id || null,
        userName: req.authUser?.username || 'Admin',
        userRole: req.authUser?.role || 'admin',
        action: 'Waive Late Penalty',
        module: 'Billing',
        status: 'success',
        description: `Waived late penalty of ₱${currentPenalty.toFixed(2)} for bill ${bill.bill_reference || `B - ${bill.id}`} (${bill.full_name}, Blk ${bill.block} Lot ${bill.lot_number}).`
      });
    } catch (auditErr) {
      console.error('Audit log error in waive-penalty:', auditErr.message);
    }

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: `Late penalty of ₱${currentPenalty.toFixed(2)} waived successfully.`,
      bill: mapBill(updatedRow)
    });
  } catch (error) {
    console.error('Error waiving penalty:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ AUTOMATION: MARK OVERDUE BILLS ============
// Updates bills whose due_date has passed and are still pending/unpaid.
// Intended to be called by a scheduled task/cron job.
router.post('/run-overdue', requireAdminOrStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE bills
       SET status = 'overdue',
           penalty_amount = CASE WHEN COALESCE(penalty_amount, 0) = 0 THEN ROUND(amount * 0.05, 2) ELSE penalty_amount END,
           updated_at = CURRENT_TIMESTAMP
       WHERE status IN ('pending', 'unpaid')
         AND due_date IS NOT NULL
         AND due_date < CURRENT_DATE
         AND deleted_at IS NULL
       RETURNING id, homeowner_id, bill_type, amount, penalty_amount, due_date, bill_reference`
    );

    const updated = result.rows;

    for (const bill of updated) {
      try {
        const resident = await pool.query('SELECT id, lot_number, block, full_name FROM homeowners WHERE id = $1 LIMIT 1', [bill.homeowner_id]);
        if (resident.rows.length > 0) {
          await createNotification(pool, {
            userId: resident.rows[0].id,
            type: 'bill',
            title: 'Bill Overdue',
            message: `Your bill ${bill.bill_reference || `B - ${bill.id.toString().padStart(2, '0')}`} for ${bill.bill_type} (₱${bill.amount}) was due on ${bill.due_date} and is now overdue.`,
            relatedId: bill.id,
            relatedType: 'bill'
          });
        }
      } catch (notifErr) {
        console.error('Overdue notification error:', notifErr.message);
      }
    }

    if (updated.length > 0) {
      try {
        await broadcastToAdminsAndStaff(pool, {
          type: 'bill_overdue',
          title: 'Bills Marked Overdue',
          message: `${updated.length} bill(s) have been marked as overdue. (by ${req.authUser?.username || 'System'})`,
          relatedId: null,
          relatedType: 'bill',
          actorName: req.authUser?.username || 'System'
        });
      } catch (notifError) {
        console.error('Failed to create admin/staff notification:', notifError.message);
      }
    }

    res.json({
      success: true,
      updatedCount: updated.length,
      bills: updated
    });
  } catch (error) {
    console.error('Error running overdue automation:', error);
    res.status(500).json({ error: error.message });
  }
});


// ============================================================================
// NOTIFY ALL UNPAID BILLS (BROADCAST TRIGGER)
// ============================================================================
router.post('/notify-all-unpaid', requireAdminOrStaff, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Query ALL active bills that are unpaid/pending/overdue
    const query = `
      SELECT 
        b.id AS bill_id,
        b.bill_reference,
        b.amount,
        b.bill_type,
        b.due_date,
        b.billing_period,
        h.id AS homeowner_id,
        h.first_name,
        h.last_name,
        h.full_name,
        h.email,
        h.phone,
        h.lot_number,
        h.block
      FROM bills b
      INNER JOIN homeowners h ON b.homeowner_id = h.id
      WHERE LOWER(b.status) IN ('unpaid', 'overdue', 'pending')
        AND b.deleted_at IS NULL
        AND LOWER(h.status) = 'active'
      ORDER BY b.id ASC;
    `;

    const { rows: unpaidBills } = await client.query(query);

    if (unpaidBills.length === 0) {
      await client.query('COMMIT');
      return res.status(200).json({
        success: true,
        notifiedCount: 0,
        message: 'No outstanding unpaid bills found to notify.'
      });
    }

    const actor = req.authUser?.username || 'Admin';

    for (const bill of unpaidBills) {
      const name = bill.full_name || `${bill.first_name || ''} ${bill.last_name || ''}`.trim() || 'Homeowner';
      const formattedDate = bill.due_date ? new Date(bill.due_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'immediate';
      const formattedAmount = Number(bill.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 });
      const ref = bill.bill_reference || `B - ${String(bill.bill_id).padStart(2, '0')}`;
      
      const title = `Payment Reminder: ${bill.bill_type || 'Unpaid Bill'}`;
      const message = `${ref} (${bill.bill_type || 'Assessment'}): Outstanding balance of ₱${formattedAmount} for Blk ${bill.block || '-'} Lot ${bill.lot_number || '-'} is due on ${formattedDate}.`;

      // 1. Insert or update notification record for every individual bill
      await client.query(`
        INSERT INTO notifications (user_id, title, message, type, related_id, related_type, status, created_at, user_type)
        VALUES ($1, $2, $3, $4, $5, $6, 'unread', NOW(), 'homeowner')
        ON CONFLICT (user_id, type, related_id, related_type)
        DO UPDATE SET 
          title = EXCLUDED.title,
          message = EXCLUDED.message,
          status = 'unread',
          created_at = NOW()
      `, [
        bill.homeowner_id,
        title,
        message,
        'BILLING_REMINDER',
        bill.bill_id,
        'bill'
      ]);

      // 2. Simulated log
      console.log(`[MANUAL NOTIFY] Reminder dispatched to ${name} for ${ref} (${bill.bill_type}) - Amount: ₱${formattedAmount}`);
    }

    // 3. Log to audit_logs
    try {
      await logAudit({
        userId: req.authUser?.id || null,
        userName: actor,
        userRole: req.authUser?.role || 'admin',
        action: 'BROADCAST_PAYMENT_REMINDERS',
        module: 'Billing',
        status: 'success',
        description: `Broadcasted payment reminders for ${unpaidBills.length} unpaid bill statement(s)`
      });
    } catch (auditErr) {
      console.error('Audit log error in notify-all-unpaid:', auditErr.message);
    }

    await client.query('COMMIT');

    // Real-time broadcast notification event via Socket.io
    if (io) {
      io.emit('dashboard_update');
      io.emit('notification_update');
    }

    return res.status(200).json({
      success: true,
      notifiedCount: unpaidBills.length,
      message: `Successfully sent payment reminders for ${unpaidBills.length} unpaid bill statement(s).`
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error broadcasting unpaid bills notifications:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to broadcast reminders.'
    });
  } finally {
    client.release();
  }
});

export default router;
