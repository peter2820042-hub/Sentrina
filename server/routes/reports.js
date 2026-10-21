// ============ REPORTS ROUTES ============
// Aggregated reporting endpoints for admin and staff dashboards

import express from 'express';
import pool from '../config/db.js';
import { getReportsTables } from '../controllers/reportsController.js';

const router = express.Router();

// ============ GET REPORTS TABLES (PURE ACCOUNTING DATA GRIDS) ============
router.get('/tables', getReportsTables);

// ============ GET REPORTS SUMMARY ============
router.get('/summary', async (req, res) => {
  try {
    const [
      residentsResult,
      billsResult,
      paymentsResult,
      violationsResult,
      paidBillsResult,
      pendingBillsResult,
      overdueBillsResult
    ] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM homeowners'),
      pool.query('SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM bills '),
      pool.query("SELECT COUNT(*) as count, COALESCE(SUM(COALESCE(paymongo_net_amount, amount)), 0) as total FROM payments WHERE status = $1 ", ['paid']),
      pool.query('SELECT COUNT(*) as count, COALESCE(SUM(penalty), 0) as total FROM violations '),
      pool.query("SELECT COUNT(*) as count FROM bills WHERE status = 'paid' "),
      pool.query("SELECT COUNT(*) as count FROM bills WHERE status IN ('pending', 'unpaid') "),
      pool.query("SELECT COUNT(*) as count FROM bills WHERE status = 'overdue' ")
    ]);

    res.json({
      totalResidents: parseInt(residentsResult.rows[0].count),
      totalBills: parseInt(billsResult.rows[0].count),
      totalBillsAmount: parseFloat(billsResult.rows[0].total),
      totalPayments: parseInt(paymentsResult.rows[0].count),
      totalPaymentsAmount: parseFloat(paymentsResult.rows[0].total),
      totalViolations: parseInt(violationsResult.rows[0].count),
      totalViolationsAmount: parseFloat(violationsResult.rows[0].total),
      paidBills: parseInt(paidBillsResult.rows[0].count),
      pendingBills: parseInt(pendingBillsResult.rows[0].count),
      overdueBills: parseInt(overdueBillsResult.rows[0].count)
    });
  } catch (error) {
    console.error('Error fetching reports summary:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET BILLS FOR REPORTS ============
router.get('/bills', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;
    const { startDate, endDate, block, status, billType, q } = req.query;

    const conditions = ['1=1'];
    const values = [];
    let idx = 1;

    if (startDate) { conditions.push(`b.date_issued >= $${idx++}`); values.push(startDate); }
    if (endDate) { conditions.push(`b.date_issued <= $${idx++}`); values.push(endDate); }
    if (block) { conditions.push(`h.block = $${idx++}`); values.push(block); }
    if (status) { conditions.push(`LOWER(b.status) = LOWER($${idx++})`); values.push(status); }
    if (billType) { conditions.push(`b.bill_type = $${idx++}`); values.push(billType); }
    if (q && q.trim()) {
      const qLower = `%${q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(b.bill_reference) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(COALESCE(h.block, '')) LIKE $${idx++}
      )`);
      values.push(qLower, qLower, qLower, qLower);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM bills b JOIN homeowners h ON b.homeowner_id = h.id ${whereClause}`;
    const [countResult, dataResult] = await Promise.all([
      pool.query(countSql, values),
      pool.query(`SELECT b.id, b.bill_reference, h.lot_number, h.block, h.full_name AS resident_name, b.bill_type,
                     b.billing_period, b.amount, b.date_issued, b.due_date, b.status, b.date_paid,
                     b.payment_method, b.amount_paid
              FROM bills b
              JOIN homeowners h ON b.homeowner_id = h.id
              ${whereClause}
              ORDER BY b.id DESC
              LIMIT $${idx++} OFFSET $${idx++}`, [...values, limit, offset])
    ]);

    const mapped = dataResult.rows.map(b => ({
      id: b.id,
      billReference: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
      lotNumber: b.lot_number,
      block: b.block,
      residentName: b.resident_name,
      billType: b.bill_type,
      billingPeriod: b.billing_period || 'N/A',
      amount: parseFloat(b.amount),
      dateIssued: b.date_issued,
      dueDate: b.due_date,
      status: b.status,
      datePaid: b.date_paid || null,
      paymentMethod: b.payment_method || null,
      amountPaid: b.amount_paid ? parseFloat(b.amount_paid) : null
    }));

    res.json({
      data: mapped,
      pagination: { page, limit, total: parseInt(countResult.rows[0].count), totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching reports bills:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET PAYMENTS FOR REPORTS ============
router.get('/payments', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;
    const { startDate, endDate, block, status, q } = req.query;

    const conditions = ["p.status = $1"];
    const values = ['paid'];
    let idx = 2;

    if (startDate) { conditions.push(`p.payment_date >= $${idx++}`); values.push(startDate); }
    if (endDate) { conditions.push(`p.payment_date <= $${idx++}`); values.push(endDate); }
    if (block) { conditions.push(`h.block = $${idx++}`); values.push(block); }
    if (status) { conditions.push(`LOWER(p.status) = LOWER($${idx++})`); values.push(status); }
    if (q && q.trim()) {
      const qLower = `%${q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(COALESCE(h.block, '')) LIKE $${idx++}
      )`);
      values.push(qLower, qLower, qLower);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const countSql = `SELECT COUNT(*) as count FROM payments p JOIN homeowners h ON p.homeowner_id = h.id ${whereClause}`;
    const [countResult, dataResult] = await Promise.all([
      pool.query(countSql, values),
      pool.query(`SELECT p.id, h.lot_number, h.block, h.full_name AS resident_name, p.amount, p.payment_date,
                     p.payment_method, p.status, p.approved_date, p.payment_type,
                     p.paymongo_payment_id, p.paymongo_net_amount, p.paymongo_fee_amount
              FROM payments p
              JOIN homeowners h ON p.homeowner_id = h.id
              ${whereClause}
              ORDER BY p.id DESC
              LIMIT $${idx++} OFFSET $${idx++}`, [...values, limit, offset])
    ]);

    const mapped = dataResult.rows.map(p => ({
      id: p.id,
      lotNumber: p.lot_number,
      block: p.block,
      residentName: p.resident_name,
      amount: (p.status.toLowerCase() === 'paid' && p.paymongo_net_amount) ? parseFloat(p.paymongo_net_amount) : parseFloat(p.amount),
      grossAmount: parseFloat(p.amount),
      feeAmount: p.paymongo_fee_amount ? parseFloat(p.paymongo_fee_amount) : 0,
      netAmount: (p.status.toLowerCase() === 'paid' && p.paymongo_net_amount) ? parseFloat(p.paymongo_net_amount) : parseFloat(p.amount),
      paymongoPaymentId: p.paymongo_payment_id || null,
      paymentDate: p.payment_date,
      paymentMethod: p.payment_method,
      status: p.status,
      approvedDate: p.approved_date,
      paymentType: p.payment_type
    }));

    res.json({
      data: mapped,
      pagination: { page, limit, total: parseInt(countResult.rows[0].count), totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching payments for reports:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET RESIDENTS FOR REPORTS ============
router.get('/residents', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;
    const { block, status, q } = req.query;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (block) { conditions.push(`h.block = $${idx++}`); values.push(block); }
    if (status) { conditions.push(`LOWER(h.status) = LOWER($${idx++})`); values.push(status); }
    if (q && q.trim()) {
      const qLower = `%${q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(COALESCE(h.block, '')) LIKE $${idx++} OR
        LOWER(h.email) LIKE $${idx++}
      )`);
      values.push(qLower, qLower, qLower, qLower);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM homeowners h ${whereClause}`;
    const [countResult, dataResult] = await Promise.all([
      pool.query(countSql, values),
      pool.query(`SELECT h.id, h.username, h.full_name, h.lot_number, h.block, h.email, h.phone, h.role, h.status, h.date_registered
              FROM homeowners h
              ${whereClause}
              ORDER BY h.id ASC
              LIMIT $${idx++} OFFSET $${idx++}`, [...values, limit, offset])
    ]);

    const mapped = dataResult.rows.map(r => ({
      id: r.id,
      username: r.username,
      fullName: r.full_name,
      lotNumber: r.lot_number,
      block: r.block,
      email: r.email,
      phone: r.phone,
      role: r.role,
      status: r.status,
      dateRegistered: r.date_registered
    }));

    res.json({
      data: mapped,
      pagination: { page, limit, total: parseInt(countResult.rows[0].count), totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching residents for reports:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET VIOLATIONS FOR REPORTS ============
router.get('/violations', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;
    const { startDate, endDate, block, status, q } = req.query;

    const conditions = ['1=1'];
    const values = [];
    let idx = 1;

    if (startDate) { conditions.push(`v.date_issued >= $${idx++}`); values.push(startDate); }
    if (endDate) { conditions.push(`v.date_issued <= $${idx++}`); values.push(endDate); }
    if (block) { conditions.push(`h.block = $${idx++}`); values.push(block); }
    if (status) { conditions.push(`LOWER(v.status) = LOWER($${idx++})`); values.push(status); }
    if (q && q.trim()) {
      const qLower = `%${q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(v.violation_type) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(COALESCE(h.block, '')) LIKE $${idx++}
      )`);
      values.push(qLower, qLower, qLower, qLower);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM violations v JOIN homeowners h ON v.homeowner_id = h.id ${whereClause}`;
    const [countResult, dataResult] = await Promise.all([
      pool.query(countSql, values),
      pool.query(`SELECT v.id, h.lot_number, h.block, h.full_name AS resident_name, v.violation_type, v.description,
                     v.date_issued, v.due_date, v.status, v.penalty
              FROM violations v
              JOIN homeowners h ON v.homeowner_id = h.id
              ${whereClause}
              ORDER BY v.id DESC
              LIMIT $${idx++} OFFSET $${idx++}`, [...values, limit, offset])
    ]);

    const mapped = dataResult.rows.map(v => ({
      id: v.id,
      lotNumber: v.lot_number,
      block: v.block,
      residentName: v.resident_name || 'Unknown',
      violationType: v.violation_type,
      description: v.description,
      dateIssued: v.date_issued,
      dueDate: v.due_date,
      status: v.status,
      penalty: parseFloat(v.penalty) || 0
    }));

    res.json({
      data: mapped,
      pagination: { page, limit, total: parseInt(countResult.rows[0].count), totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching reports violations:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
