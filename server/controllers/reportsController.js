// ==============================================================================
// REPORTS CONTROLLER - SENTRINA SUBDIVISION MANAGEMENT SYSTEM
// Endpoint: GET /api/reports/tables
// Pure accounting data grids & ledgers (Payments, Billing, Violations, Residents)
// ==============================================================================

import pool from '../config/db.js';

const PHILIPPINES_TIMEZONE = 'Asia/Manila';

const getPhilippineDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PHILIPPINES_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const formatUtcDate = (date) => date.toISOString().slice(0, 10);

export const getReportsTables = async (req, res) => {
  try {
    const { timeframe = 'monthly', date_value, status, block } = req.query;

    // Helper to calculate date range based on timeframe & date_value
    const getDateRange = (tf, val) => {
      let start = null;
      let end = null;

      if (tf === 'daily') {
        const target = val || getPhilippineDateString();
        if (/^\d{4}-\d{2}-\d{2}$/.test(target)) {
          const parsed = new Date(`${target}T00:00:00.000Z`);
          if (!Number.isNaN(parsed.getTime()) && formatUtcDate(parsed) === target) {
            start = target;
            end = target;
          }
        }
      } else if (tf === 'weekly') {
        const weekMatch = String(val || '').match(/^(\d{4})-W(\d{2})$/);
        if (weekMatch) {
          const year = Number(weekMatch[1]);
          const week = Number(weekMatch[2]);
          if (week >= 1 && week <= 53) {
            const januaryFourth = new Date(Date.UTC(year, 0, 4));
            const weekday = januaryFourth.getUTCDay() || 7;
            const monday = new Date(januaryFourth);
            monday.setUTCDate(januaryFourth.getUTCDate() - weekday + 1 + (week - 1) * 7);

            const thursday = new Date(monday);
            thursday.setUTCDate(monday.getUTCDate() + 3);
            if (thursday.getUTCFullYear() === year) {
              const sunday = new Date(monday);
              sunday.setUTCDate(monday.getUTCDate() + 6);
              start = formatUtcDate(monday);
              end = formatUtcDate(sunday);
            }
          }
        }
      } else if (tf === 'yearly') {
        const fallbackYear = getPhilippineDateString().slice(0, 4);
        const year = String(val || fallbackYear);
        if (/^\d{4}$/.test(year)) {
          start = `${year}-01-01`;
          end = `${year}-12-31`;
        }
      } else {
        // default: monthly (val: 'YYYY-MM')
        const currentDate = getPhilippineDateString();
        const monthMatch = String(val || currentDate.slice(0, 7)).match(/^(\d{4})-(\d{2})$/);
        if (monthMatch && Number(monthMatch[2]) >= 1 && Number(monthMatch[2]) <= 12) {
          const [, year, month] = monthMatch;
          const lastDay = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
          start = `${year}-${month}-01`;
          end = `${year}-${month}-${String(lastDay).padStart(2, '0')}`;
        }
      }
      return { start, end };
    };

    const dateRange = getDateRange(timeframe, date_value);

    // ==========================================
    // 1. PAYMENTS LEDGER QUERY
    // ==========================================
    const payParams = [];
    let payIdx = 1;
    let payConditions = ['(p.deleted_at IS NULL)'];

    if (dateRange.start && dateRange.end) {
      payConditions.push(`p.payment_date >= $${payIdx++}::date`);
      payParams.push(dateRange.start);
      payConditions.push(`p.payment_date <= $${payIdx++}::date`);
      payParams.push(dateRange.end);
    }
    if (status && status !== 'all') {
      payConditions.push(`LOWER(p.status) = LOWER($${payIdx++})`);
      payParams.push(status);
    }
    if (block) {
      payConditions.push(`h.block = $${payIdx++}`);
      payParams.push(block);
    }

    const paymentsQuery = `
      SELECT 
        p.id,
        COALESCE(p.paymongo_reference_number, CONCAT('RCPT-', LPAD(p.id::text, 6, '0'))) AS receipt_no,
        h.full_name AS resident_name,
        h.block,
        h.lot_number,
        COALESCE(p.payment_method, 'Cash') AS payment_method,
        CASE 
          WHEN LOWER(COALESCE(p.payment_method, 'Cash')) = 'cash' THEN 'Staff / Cashier'
          ELSE 'PayMongo E-Wallet'
        END AS processed_by,
        p.amount AS amount_paid,
        p.payment_date,
        p.created_at AT TIME ZONE current_setting('TIMEZONE') AS payment_timestamp,
        p.status
      FROM payments p
      JOIN homeowners h ON p.homeowner_id = h.id
      WHERE ${payConditions.join(' AND ')}
      ORDER BY p.payment_date DESC, p.id DESC
    `;

    // ==========================================
    // 2. BILLING AUDIT QUERY
    // ==========================================
    const billParams = [];
    let billIdx = 1;
    let billConditions = ['(b.deleted_at IS NULL)'];

    if (dateRange.start && dateRange.end) {
      billConditions.push(`b.date_issued >= $${billIdx++}::date`);
      billParams.push(dateRange.start);
      billConditions.push(`b.date_issued <= $${billIdx++}::date`);
      billParams.push(dateRange.end);
    }
    if (status && status !== 'all') {
      billConditions.push(`LOWER(b.status) = LOWER($${billIdx++})`);
      billParams.push(status);
    }
    if (block) {
      billConditions.push(`h.block = $${billIdx++}`);
      billParams.push(block);
    }

    const billingQuery = `
      SELECT 
        b.id,
        COALESCE(b.bill_reference, CONCAT('BILL-', LPAD(b.id::text, 6, '0'))) AS bill_ref,
        b.bill_type,
        b.billing_period,
        h.full_name AS resident_name,
        h.block,
        h.lot_number,
        b.amount AS base_amount,
        COALESCE(b.penalty_amount, 0.00) AS penalty,
        (b.amount + COALESCE(b.penalty_amount, 0.00)) AS total_amount,
        b.date_issued,
        b.due_date,
        CASE 
          WHEN LOWER(b.status) = 'paid' THEN 0
          WHEN CURRENT_DATE > b.due_date THEN (CURRENT_DATE - b.due_date)
          ELSE 0
        END AS days_overdue,
        b.status
      FROM bills b
      JOIN homeowners h ON b.homeowner_id = h.id
      WHERE ${billConditions.join(' AND ')}
      ORDER BY b.due_date DESC, b.id DESC
    `;

    // ==========================================
    // 3. VIOLATIONS RECORD QUERY
    // ==========================================
    const vioParams = [];
    let vioIdx = 1;
    let vioConditions = ['(v.deleted_at IS NULL)'];

    if (dateRange.start && dateRange.end) {
      vioConditions.push(`v.date_issued >= $${vioIdx++}::date`);
      vioParams.push(dateRange.start);
      vioConditions.push(`v.date_issued <= $${vioIdx++}::date`);
      vioParams.push(dateRange.end);
    }
    if (status && status !== 'all') {
      vioConditions.push(`LOWER(v.status) = LOWER($${vioIdx++})`);
      vioParams.push(status);
    }
    if (block) {
      vioConditions.push(`h.block = $${vioIdx++}`);
      vioParams.push(block);
    }

    const violationsQuery = `
      SELECT 
        v.id,
        COALESCE(v.reference_number, CONCAT('VIO-', LPAD(v.id::text, 6, '0'))) AS ticket_id,
        h.full_name AS violator_name,
        h.block,
        h.lot_number,
        v.violation_type AS offense,
        COALESCE(v.penalty, 0.00) AS fine_amount,
        v.date_issued,
        v.due_date,
        COALESCE(v.description, '-') AS remarks,
        v.status
      FROM violations v
      JOIN homeowners h ON v.homeowner_id = h.id
      WHERE ${vioConditions.join(' AND ')}
      ORDER BY v.date_issued DESC, v.id DESC
    `;

    // ==========================================
    // 4. RESIDENTS REGISTRY & WALLET AUDIT QUERY
    // ==========================================
    const resParams = [];
    let resIdx = 1;
    let resConditions = ['1=1'];

    if (status && status !== 'all') {
      resConditions.push(`LOWER(h.status) = LOWER($${resIdx++})`);
      resParams.push(status);
    }
    if (block) {
      resConditions.push(`h.block = $${resIdx++}`);
      resParams.push(block);
    }

    const residentsQuery = `
      SELECT 
        h.id,
        CONCAT('RES-', LPAD(h.id::text, 5, '0')) AS resident_code,
        h.full_name AS name,
        h.block,
        h.lot_number,
        COALESCE(h.property_ownership_type, 'Homeowner') AS property_status,
        COALESCE(h.phone, h.email, '-') AS contact,
        COALESCE(h.date_registered, h.created_at::date) AS move_in_date,
        COALESCE(h.credit_balance, 0.00) AS advance_credit_balance,
        h.status
      FROM homeowners h
      WHERE ${resConditions.join(' AND ')}
      ORDER BY h.block ASC, h.lot_number ASC, h.full_name ASC
    `;

    // Execute queries concurrently for maximum database efficiency
    const [paymentsRes, billingRes, violationsRes, residentsRes] = await Promise.all([
      pool.query(paymentsQuery, payParams),
      pool.query(billingQuery, billParams),
      pool.query(violationsQuery, vioParams),
      pool.query(residentsQuery, resParams)
    ]);

    // Format rows & parse numerics
    const payments = paymentsRes.rows.map(r => ({
      id: r.id,
      receiptNo: r.receipt_no,
      residentName: r.resident_name,
      block: r.block,
      lotNumber: r.lot_number,
      unit: r.block && r.lot_number ? `Blk ${r.block}, Lot ${r.lot_number}` : (r.block ? `Blk ${r.block}` : '-'),
      paymentMethod: r.payment_method,
      processedBy: r.processed_by,
      amountPaid: parseFloat(r.amount_paid) || 0,
      paymentDate: r.payment_date,
      paymentTimestamp: r.payment_timestamp,
      status: r.status
    }));

    const billing = billingRes.rows.map(r => ({
      id: r.id,
      billRef: r.bill_ref,
      billType: r.bill_type,
      billingPeriod: r.billing_period || '-',
      residentName: r.resident_name,
      block: r.block,
      lotNumber: r.lot_number,
      unit: r.block && r.lot_number ? `Blk ${r.block}, Lot ${r.lot_number}` : (r.block ? `Blk ${r.block}` : '-'),
      baseAmount: parseFloat(r.base_amount) || 0,
      penalty: parseFloat(r.penalty) || 0,
      totalAmount: parseFloat(r.total_amount) || 0,
      dateIssued: r.date_issued,
      dueDate: r.due_date,
      daysOverdue: parseInt(r.days_overdue, 10) || 0,
      status: r.status
    }));

    const violations = violationsRes.rows.map(v => ({
      id: v.id,
      ticketId: v.ticket_id,
      violatorName: v.violator_name,
      block: v.block,
      lotNumber: v.lot_number,
      unit: v.block && v.lot_number ? `Blk ${v.block}, Lot ${v.lot_number}` : (v.block ? `Blk ${v.block}` : '-'),
      offense: v.offense,
      fineAmount: parseFloat(v.fine_amount) || 0,
      dateIssued: v.date_issued,
      dueDate: v.due_date,
      remarks: v.remarks,
      status: v.status
    }));

    const residents = residentsRes.rows.map(r => ({
      id: r.id,
      residentCode: r.resident_code,
      name: r.name,
      block: r.block,
      lotNumber: r.lot_number,
      unit: r.block && r.lot_number ? `Blk ${r.block}, Lot ${r.lot_number}` : (r.block ? `Blk ${r.block}` : '-'),
      propertyStatus: r.property_status,
      contact: r.contact,
      moveInDate: r.move_in_date,
      advanceCreditBalance: parseFloat(r.advance_credit_balance) || 0,
      status: r.status
    }));

    res.json({
      success: true,
      timeframe,
      dateRange,
      meta: {
        serverTimestamp: new Date().toISOString(),
        totalPaymentsCount: payments.length,
        totalBillsCount: billing.length,
        totalViolationsCount: violations.length,
        totalResidentsCount: residents.length
      },
      data: {
        payments,
        billing,
        violations,
        residents
      }
    });

  } catch (error) {
    console.error('Error in getReportsTables controller:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
