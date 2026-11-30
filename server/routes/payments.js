// ============ PAYMENTS ROUTES ============
// CRUD operations for payments

import express from 'express';
import crypto from 'crypto';
import pool from '../config/db.js';
import { createNotification, broadcastToAdminsAndStaff } from './notifications.js';
import { io } from '../socket.js';
import { getHomeownerByLotBlock } from '../utils/helpers.js';
import { paymentCreateSchema, paymentUpdateSchema, paymentMultiSchema, validate } from '../utils/validate.js';
import { assertHomeownerAccess, requireAdminOrStaff } from '../middlewares/auth.js';

const router = express.Router();

const authorizePaymentAccess = (req, res, payment) => {
  const authUser = req.jwtUser || req.authUser;
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (['admin', 'staff'].includes(authUser.role)) return null;
  if (authUser.role === 'homeowner' && String(authUser.id) === String(payment.homeowner_id)) return null;
  return res.status(403).json({ error: 'You are not authorized to access this payment' });
};

// ============ GET PAYMENT BY BILL ID ============
router.get('/bill/:billId', async (req, res) => {
  try {
    const { billId } = req.params;
    const result = await pool.query(
      `SELECT p.* FROM payments p 
       JOIN payment_items pi ON p.id = pi.payment_id 
       WHERE pi.item_type = 'bill' AND pi.item_id = $1 
       ORDER BY p.id DESC LIMIT 1`,
      [billId]
    );
    if (result.rows.length === 0) {
      return res.json(null);
    }
    const p = result.rows[0];
    const accessError = authorizePaymentAccess(req, res, p);
    if (accessError) return;
    res.json({
       id: p.id,
       amount: parseFloat(p.amount),
       paymentDate: p.payment_date,
       paymentMethod: p.payment_method,
       status: p.status,
       approvedDate: p.approved_date,
       paymentType: p.payment_type,
       isOnlinePayment: p.payment_type === 'online_payment',
       paymongoCheckoutSessionId: p.paymongo_checkout_session_id || null,
       paymongoReferenceNumber: p.paymongo_reference_number || null,
       paymongoNetAmount: p.paymongo_net_amount ? parseFloat(p.paymongo_net_amount) : null,
       paymongoFeeAmount: p.paymongo_fee_amount ? parseFloat(p.paymongo_fee_amount) : null,
       homeownerId: p.homeowner_id,
       cashTendered: p.cash_tendered ? parseFloat(p.cash_tendered) : null,
       changeAmount: p.change_amount ? parseFloat(p.change_amount) : null
    });
  } catch (error) {
    console.error('Error fetching payment by bill ID:', error);
    res.status(500).json({ error: error.message });
  }
});


const mapPayment = (p) => ({
  id: p.id,
  amount: parseFloat(p.amount),
  paymentDate: p.payment_date,
  paymentMethod: p.payment_method,
  status: p.status,
  approvedDate: p.approved_date,
  paymentType: p.payment_type,
  isOnlinePayment: p.payment_type === 'online_payment',
  paymongoCheckoutSessionId: p.paymongo_checkout_session_id || null,
  paymongoReferenceNumber: p.paymongo_reference_number || null,
  paymongoNetAmount: p.paymongo_net_amount ? parseFloat(p.paymongo_net_amount) : null,
  paymongoFeeAmount: p.paymongo_fee_amount ? parseFloat(p.paymongo_fee_amount) : null,
  homeownerId: p.homeowner_id
});

// Resolve homeowner id + block from lot_number (lot_number is unique per homeowner).
async function getHomeownerRef(lotNumber) {
  if (!lotNumber) return { homeownerId: null, block: null };
  const r = await pool.query(
    'SELECT id, block FROM homeowners WHERE lot_number = $1 LIMIT 1',
    [lotNumber]
  );
  if (r.rows.length === 0) return { homeownerId: null, block: null };
  return { homeownerId: r.rows[0].id, block: r.rows[0].block };
}

// Mark violations linked to a payment as paid
async function markViolationItemsAsPaid(client, paymentId, paymentMethod, paymentDate) {
  const violationItemRows = await client.query(
    'SELECT item_id, amount_applied FROM payment_items WHERE payment_id = $1 AND item_type = $2',
    [paymentId, 'violation']
  );

  if (violationItemRows.rows.length === 0) return;

  const violationIds = violationItemRows.rows.map(r => r.item_id);

  await client.query(
    `UPDATE violations SET status = 'paid', updated_at = CURRENT_TIMESTAMP WHERE id = ANY($1) AND status NOT IN ('paid', 'resolved')`,
    [violationIds]
  );
}

// ============ GET ALL PAYMENTS (admin) ============
// Returns one row per bill item (not grouped)
router.get('/', async (req, res) => {

  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let idx = 1;

    const authUser = req.jwtUser || req.authUser;
    if (!authUser || !['admin', 'staff', 'homeowner'].includes(authUser.role)) {
      return res.status(403).json({ error: 'Not authorized to view payments' });
    }
    if (authUser.role === 'homeowner') {
      conditions.push(`p.homeowner_id = $${idx++}`);
      values.push(authUser.id);
    }

    const statusParam = req.query.status;
    if (statusParam) {
      const statuses = statusParam.split(',').map(s => s.trim()).filter(Boolean);
      if (statuses.length > 0) {
        conditions.push(`p.status = ANY($${idx++})`);
        values.push(statuses);
      }
    }

    if (req.query.method) {
      conditions.push(`LOWER(p.payment_method) = LOWER($${idx++})`);
      values.push(req.query.method);
    }
    if (req.query.block) {
      conditions.push(`h.block = $${idx++}`);
      values.push(req.query.block);
    }
    if (req.query.lotNumber) {
      conditions.push(`h.lot_number = $${idx++}`);
      values.push(req.query.lotNumber);
    }
    if (req.query.date) {
      if (req.query.date.length === 7) {
        conditions.push(`TO_CHAR(p.payment_date, 'YYYY-MM') = $${idx++}`);
        values.push(req.query.date);
      } else {
        conditions.push(`p.payment_date = $${idx++}`);
        values.push(req.query.date);
      }
    }
    if (req.query.q && req.query.q.trim()) {
      const q = `%${req.query.q.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(h.full_name) LIKE $${idx++} OR
        LOWER(h.lot_number) LIKE $${idx++} OR
        LOWER(COALESCE(h.block, '')) LIKE $${idx++} OR
        LOWER(p.payment_method) LIKE $${idx++} OR
        LOWER(p.status) LIKE $${idx++}
      )`);
      values.push(q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) as count FROM payments p JOIN homeowners h ON p.homeowner_id = h.id ${whereClause}`;
    const countResult = await pool.query(countSql, values);
    const total = parseInt(countResult.rows[0].count);

    const dataSql = `
      SELECT p.id, p.homeowner_id, p.amount, p.payment_date,
             p.payment_method, p.status, p.approved_date, p.payment_type,
             p.cash_tendered, p.change_amount,
             p.paymongo_checkout_session_id, p.paymongo_payment_id, p.paymongo_reference_number,
             p.paymongo_net_amount, p.paymongo_fee_amount,
             h.lot_number, h.block, h.full_name AS resident_name
      FROM payments p
      JOIN homeowners h ON p.homeowner_id = h.id
      ${whereClause}
      ORDER BY p.id DESC
      LIMIT $${idx++} OFFSET $${idx++}
    `;
    const result = await pool.query(dataSql, [...values, limit, offset]);


    if (result.rows.length === 0) {
      return res.json({ data: [], pagination: { page, limit, total: 0, totalPages: 1 } });
    }

    const paymentIds = result.rows.map(p => p.id);
    const itemRows = await pool.query(
      'SELECT pi.*, b.bill_reference, b.bill_type FROM payment_items pi LEFT JOIN bills b ON pi.item_type = \'bill\' AND pi.item_id = b.id WHERE pi.payment_id = ANY($1)',
      [paymentIds]
    );

    const itemsByPayment = new Map();
    for (const item of itemRows.rows) {
      if (!itemsByPayment.has(item.payment_id)) {
        itemsByPayment.set(item.payment_id, []);
      }
      itemsByPayment.get(item.payment_id).push(item);
    }

    const expandedItems = [];

    for (const payment of result.rows) {
      const items = itemsByPayment.get(payment.id) || [];
      const hasItems = items.length > 0;

      if (!hasItems) {
        const isLegacyTopup = payment.payment_type === 'advance_credit_topup';
        expandedItems.push({
          paymentId: payment.id,
          id: `${payment.id}-unknown`,
          lotNumber: payment.lot_number,
          block: payment.block || null,
          residentName: payment.resident_name,
          totalAmount: parseFloat(payment.amount),
          paymentDate: payment.payment_date,
          paymentMethod: payment.payment_method,
          paymentType: payment.payment_type,
          status: payment.status,
          approvedDate: payment.approved_date,
          itemType: isLegacyTopup ? 'advance_credit' : 'unknown',
          itemReference: isLegacyTopup ? `ADV-${String(payment.id).padStart(2, '0')}` : null,
          itemId: null,
          billType: isLegacyTopup ? 'Advance Credit Top-Up' : null,
          amount: (payment.status.toLowerCase() === 'paid' && payment.paymongo_net_amount) ? parseFloat(payment.paymongo_net_amount) : parseFloat(payment.amount),
          grossAmount: parseFloat(payment.amount),
          feeAmount: (payment.status.toLowerCase() === 'paid' && payment.paymongo_fee_amount) ? parseFloat(payment.paymongo_fee_amount) : 0,
          netAmount: (payment.status.toLowerCase() === 'paid' && payment.paymongo_net_amount) ? parseFloat(payment.paymongo_net_amount) : parseFloat(payment.amount),
          description: isLegacyTopup ? 'Advance Credit Top-Up' : null,
          dueDate: null,
          cashTendered: payment.cash_tendered ? parseFloat(payment.cash_tendered) : null,
          changeAmount: payment.change_amount ? parseFloat(payment.change_amount) : null,
          isOnlinePayment: payment.payment_type === 'online_payment' ? true : null,
          paymongoCheckoutSessionId: payment.paymongo_checkout_session_id || null,
          paymongoPaymentId: payment.paymongo_payment_id || null,
          paymongoReferenceNumber: payment.paymongo_reference_number || null,
          paymongoNetAmount: payment.paymongo_net_amount ? parseFloat(payment.paymongo_net_amount) : null,
          paymongoFeeAmount: payment.paymongo_fee_amount ? parseFloat(payment.paymongo_fee_amount) : null,
        });
        continue;
      }

      const feeAmount = (payment.status.toLowerCase() === 'paid' && payment.paymongo_fee_amount) ? parseFloat(payment.paymongo_fee_amount) : 0;
      const feePerItem = items.length > 0 ? (feeAmount / items.length) : 0;

      for (const item of items) {
        const itemRef = item.bill_reference || `B - ${item.item_id.toString().padStart(2, '0')}`;

        const itemGross = parseFloat(item.amount_applied);
        const itemNet = Math.max(0, itemGross - feePerItem);

        expandedItems.push({
          paymentId: payment.id,
          id: `${payment.id}-${itemRef}`,
          lotNumber: payment.lot_number,
          block: payment.block || null,
          residentName: payment.resident_name,
          totalAmount: parseFloat(payment.amount),
          paymentDate: payment.payment_date,
          paymentMethod: payment.payment_method,
          paymentType: payment.payment_type,
          status: payment.status,
          approvedDate: payment.approved_date,
          itemType: item.item_type,
          itemReference: itemRef,
          itemId: item.item_id,
          amount: itemNet,
          grossAmount: itemGross,
          feeAmount: feePerItem,
          netAmount: itemNet,
          billType: item.bill_type || null,
          description: null,
          dueDate: null,
          cashTendered: payment.cash_tendered ? parseFloat(payment.cash_tendered) : null,
          changeAmount: payment.change_amount ? parseFloat(payment.change_amount) : null,
          isOnlinePayment: payment.payment_type === 'online_payment' ? true : null,
          paymongoCheckoutSessionId: payment.paymongo_checkout_session_id || null,
          paymongoPaymentId: payment.paymongo_payment_id || null,
          paymongoReferenceNumber: payment.paymongo_reference_number || null,
          paymongoNetAmount: payment.paymongo_net_amount ? parseFloat(payment.paymongo_net_amount) : null,
          paymongoFeeAmount: payment.paymongo_fee_amount ? parseFloat(payment.paymongo_fee_amount) : null,
        });
      }
    }

    res.json({
      data: expandedItems,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET PAYMENTS/TRANSACTIONS FOR USER ============
router.get('/user/:lotNumber', async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const accessError = await assertHomeownerAccess(req, res, lotNumber);
    if (accessError) return accessError;

    const authUser = req.jwtUser || req.authUser;
    const result = await pool.query(
      `SELECT p.*, h.lot_number, h.block, h.full_name AS resident_name
       FROM payments p
       JOIN homeowners h ON p.homeowner_id = h.id
       WHERE ${authUser?.role === 'homeowner' ? 'p.homeowner_id = $1' : 'h.lot_number = $1'} AND p.status != 'pending'
       ORDER BY p.payment_date DESC`,
      [authUser?.role === 'homeowner' ? authUser.id : lotNumber]
    );
    const mapped = result.rows.map(p => ({
      id: p.id,
      description: 'Payment',
      lotNumber: p.lot_number,
      residentName: p.resident_name,
      amount: parseFloat(p.amount),
      grossAmount: parseFloat(p.amount),
      feeAmount: p.paymongo_fee_amount ? parseFloat(p.paymongo_fee_amount) : 0,
      netAmount: (p.status.toLowerCase() === 'paid' && p.paymongo_net_amount) ? parseFloat(p.paymongo_net_amount) : parseFloat(p.amount),
      date: p.payment_date,
      paymentDate: p.payment_date,
      paymentMethod: p.payment_method,
      status: p.status,
      isOnlinePayment: p.payment_type === 'online_payment',
      paymongoCheckoutSessionId: p.paymongo_checkout_session_id,
      paymongoPaymentId: p.paymongo_payment_id || null,
      paymongoReferenceNumber: p.paymongo_reference_number,
      paymongoNetAmount: p.paymongo_net_amount ? parseFloat(p.paymongo_net_amount) : null,
      paymongoFeeAmount: p.paymongo_fee_amount ? parseFloat(p.paymongo_fee_amount) : null,
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching user payments:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CREATE PAYMENT ============
router.post('/', requireAdminOrStaff, validate(paymentCreateSchema), async (req, res) => {
  const { lot_number, resident_name, bill_reference, amount, payment_date, payment_method, status } = req.validatedBody;

  try {
    const ref = await getHomeownerRef(lot_number);
    const result = await pool.query(
      `INSERT INTO payments (homeowner_id, amount, payment_date, payment_method, status, payment_type, block)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [ref.homeownerId, amount, payment_date, payment_method, status || 'pending', 'bill_payment', ref.block || null]
    );

    const newPayment = result.rows[0];
    const fullPayment = await pool.query(
      'SELECT p.*, h.lot_number, h.block, h.full_name AS resident_name FROM payments p JOIN homeowners h ON p.homeowner_id = h.id WHERE p.id = $1',
      [newPayment.id]
    );

    await broadcastToAdminsAndStaff(pool, {
      type: 'new_payment',
      title: 'New Payment Received',
      message: `A new payment of ₱${amount} has been received from Lot ${ref.block || 'N/A'}-${lot_number || 'N/A'}. Status: ${status || 'pending'}.`,
      relatedId: result.rows[0].id,
      relatedType: 'payment',
      actorName: 'System'
    });

    const responsePayment = { ...mapPayment(fullPayment.rows[0]), lotNumber: fullPayment.rows[0].lot_number, block: fullPayment.rows[0].block, residentName: fullPayment.rows[0].resident_name };
    res.json(responsePayment);
  } catch (error) {
    console.error('Error creating payment:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE PAYMENT (Approve/Reject) ============
router.put('/:id', requireAdminOrStaff, validate(paymentUpdateSchema), async (req, res) => {
  const { lot_number, resident_name, bill_reference, amount, payment_date, payment_method, status, approved_date } = req.validatedBody;
  
  try {
    const currentPayment = await pool.query('SELECT * FROM payments WHERE id = $1 ', [req.params.id]);
    if (currentPayment.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    const oldStatus = currentPayment.rows[0].status;
    const newStatus = status;
    const payment = currentPayment.rows[0];
    
    const ref = await getHomeownerRef(lot_number);
    
    const result = await pool.query(
      `UPDATE payments SET amount = $1, payment_date = $2, payment_method = $3, status = $4, approved_date = $5, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $6 RETURNING *`,
      [amount, payment_date, payment_method, status, approved_date, req.params.id]
    );
    
     if (newStatus === 'paid' && oldStatus !== 'paid') {
       const itemRows = await pool.query(
         'SELECT item_type, item_id, amount_applied FROM payment_items WHERE payment_id = $1',
         [payment.id]
       );

        const billIds = itemRows.rows.filter(r => r.item_type === 'bill').map(r => r.item_id);

        if (billIds.length > 0) {
          await pool.query(
            `UPDATE bills SET status = 'paid', payment_method = $1, date_paid = $2, amount_paid = amount WHERE id = ANY($3)`,
            [payment_method || 'Cash', approved_date || new Date().toISOString().split('T')[0], billIds]
          );
        }
      }
    
    const fullPayment = await pool.query(
      'SELECT p.*, h.lot_number, h.block, h.full_name AS resident_name FROM payments p JOIN homeowners h ON p.homeowner_id = h.id WHERE p.id = $1',
      [req.params.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    const responsePayment = { ...mapPayment(result.rows[0]), lotNumber: fullPayment.rows[0].lot_number, block: fullPayment.rows[0].block, residentName: fullPayment.rows[0].resident_name };
    res.json(responsePayment);
  } catch (error) {
    console.error('Error updating payment:', error);
    res.status(500).json({ error: error.message });
  }
});


// ============ DELETE PAYMENT ============
// Supports deleting entire payment or individual item by itemReference
router.delete('/:id', requireAdminOrStaff, async (req, res) => {
  try {
    const { itemReference } = req.query;
    const paymentId = parseInt(req.params.id);
    
    const currentPayment = await pool.query('SELECT * FROM payments WHERE id = $1 ', [paymentId]);
    if (currentPayment.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    
    const payment = currentPayment.rows[0];
    
    if (itemReference) {
      const itemRows = await pool.query(
        'SELECT * FROM payment_items WHERE payment_id = $1',
        [paymentId]
      );
      const remainingItems = itemRows.rows.filter(r => {
        const ref = r.item_type === 'bill'
          ? `B - ${r.item_id.toString().padStart(2, '0')}`
          : `V - ${r.item_id.toString().padStart(2, '0')}`;
        return ref !== itemReference;
      });

      if (remainingItems.length === 0) {
        await pool.query('UPDATE payments SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1', [paymentId]);
        return res.json({ success: true, message: 'Payment deleted' });
      }

      let newAmount = 0;
      for (const item of remainingItems) {
        if (item.item_type === 'bill') {
          const bill = await pool.query('SELECT amount FROM bills WHERE id = $1', [item.item_id]);
          newAmount += parseFloat(bill.rows[0]?.amount || 0);
        }
      }

      const itemId = parseInt(normalizedItemReference.replace(/^[BV]-/, ''));
      
      await pool.query('DELETE FROM payment_items WHERE payment_id = $1 AND item_type = $2 AND item_id = $3', [paymentId, itemType, itemId]);

      await pool.query(
        `UPDATE payments SET amount = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [newAmount, paymentId]
      );
      
      return res.json({ success: true, message: 'Payment item deleted', remainingRefs: remainingItems.length });
    }
    
    const result = await pool.query('UPDATE payments SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *', [paymentId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    await pool.query('DELETE FROM payment_items WHERE payment_id = $1', [paymentId]);
    res.json({ success: true, message: 'Payment deleted' });
  } catch (error) {
    console.error('Error deleting payment:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET UNPAID ITEMS FOR USER (bills only) ============
router.get('/user/:lotNumber/unpaid-items', async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const accessError = await assertHomeownerAccess(req, res, lotNumber);
    if (accessError) return accessError;

    const authUser = req.jwtUser || req.authUser;
    const homeowner = authUser?.role === 'homeowner'
      ? (await pool.query('SELECT id, lot_number, block, full_name FROM homeowners WHERE id = $1', [authUser.id])).rows[0]
      : await getHomeownerByLotBlock(lotNumber, null, null);
    if (!homeowner) {
      return res.json({ bills: [], totalUnpaid: 0 });
    }

        // Auto-verify any pending PayMongo payments to prevent double-billing
    try {
      const pendingPayments = await pool.query(
        `SELECT id, paymongo_checkout_session_id, amount FROM payments 
         WHERE homeowner_id = $1 AND status = 'pending' AND paymongo_checkout_session_id IS NOT NULL`,
        [homeowner.id]
      );
      
      if (pendingPayments.rows.length > 0) {
        const paymongoSecret = process.env.PAYMONGO_SECRET_KEY;
        if (paymongoSecret) {
          const fetch = (await import('node-fetch')).default;
          const encodedKey = Buffer.from(paymongoSecret + ':').toString('base64');
          
          for (const payment of pendingPayments.rows) {
            const pmResponse = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${payment.paymongo_checkout_session_id}`, {
              headers: { 'Authorization': 'Basic ' + encodedKey }
            });
            
            if (pmResponse.ok) {
              const pmData = await pmResponse.json();
              if (pmData.data && pmData.data.attributes) {
                const sessionStatus = pmData.data.attributes.status;
                const paymentsArray = pmData.data.attributes.payments || [];
                const isPaid = sessionStatus === 'paid' || pmData.data.attributes.payment_intent?.attributes?.status === 'succeeded' || paymentsArray.some(p => p.attributes.status === 'paid');
                
                if (isPaid) {
                  const client = await pool.connect();
                  const paymentDate = new Date().toISOString().split('T')[0];

                  let feeAmount = null;
                  let netAmount = null;
                  let paymongoPaymentId = null;
                  if (paymentsArray.length > 0) {
                    const primaryPayment = paymentsArray[0];
                    paymongoPaymentId = primaryPayment.id || null;
                    if (primaryPayment.attributes) {
                      if (typeof primaryPayment.attributes.fee === 'number') {
                        feeAmount = primaryPayment.attributes.fee / 100;
                      }
                      if (typeof primaryPayment.attributes.net_amount === 'number') {
                        netAmount = primaryPayment.attributes.net_amount / 100;
                      }
                    }
                  }

                  try {
                    await client.query('BEGIN');
                    await client.query(
                      `UPDATE payments 
                       SET status = 'paid', 
                           approved_date = $1, 
                           paymongo_fee_amount = COALESCE($2, paymongo_fee_amount),
                           paymongo_net_amount = COALESCE($3, paymongo_net_amount, amount),
                           paymongo_payment_id = COALESCE($4, paymongo_payment_id),
                           updated_at = CURRENT_TIMESTAMP 
                       WHERE id = $5`,
                      [paymentDate, feeAmount, netAmount, paymongoPaymentId, payment.id]
                    );
                    
                    const itemRows = await client.query('SELECT item_type, item_id FROM payment_items WHERE payment_id = $1', [payment.id]);
                    const billIds = itemRows.rows.filter(r => r.item_type === 'bill').map(r => r.item_id);
                    
        if (billIds.length > 0) {
          const billRows = await client.query(`SELECT id, status, amount FROM bills WHERE id = ANY($1) FOR UPDATE`, [billIds]);
          const isPartial = parseFloat(payment.amount) < parseFloat(billRows.rows.reduce((sum, b) => sum + parseFloat(b.amount), 0));
          if (isPartial) {
            await client.query(`UPDATE bills SET status = 'partially_paid', payment_method = $1, date_paid = $2, amount_paid = $3, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($4)`, ['GCash', paymentDate, payment.amount, billIds]);
          } else {
            await client.query(`UPDATE bills SET status = 'paid', payment_method = $1, date_paid = $2, amount_paid = amount, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($3)`, ['GCash', paymentDate, billIds]);
          }
        }

        await markViolationItemsAsPaid(client, payment.id, 'GCash', paymentDate);
                    await client.query('COMMIT');
                  } catch (e) {
                    await client.query('ROLLBACK');
                    console.error('Auto-verify DB error:', e);
                  } finally {
                    client.release();
                  }
                }
              }
            }
          }
        }
      }
    } catch (e) {
      console.error('Auto-verify process error:', e);
    }

    const billsResult = await pool.query(
      `SELECT b.id, b.bill_reference as bill_number, b.bill_type, b.billing_period, b.amount, b.due_date, b.status
        FROM bills b
        WHERE b.homeowner_id = $1 AND b.status IN ('unpaid', 'overdue') AND b.deleted_at IS NULL
        AND (b.bill_type IS NULL OR (b.bill_type::text NOT ILIKE '%violation%' AND b.bill_type::text NOT ILIKE '%penalty%' AND b.bill_type::text NOT ILIKE '%fine%'))
        ORDER BY b.due_date ASC`,
      [homeowner.id]
    );

    const violationsResult = await pool.query(
      `SELECT v.id, v.reference_number as bill_number, v.violation_type as bill_type, v.description as billing_period, v.penalty as amount, v.due_date, v.status
        FROM violations v
        WHERE v.homeowner_id = $1 AND v.status NOT IN ('paid', 'resolved') AND v.deleted_at IS NULL
        ORDER BY v.due_date ASC`,
      [homeowner.id]
    );

    const bills = billsResult.rows.map(b => ({
      id: b.id,
      billNumber: b.bill_number || `B - ${b.id.toString().padStart(2, '0')}`,
      billType: b.bill_type,
      billingPeriod: b.billing_period || 'N/A',
      amount: parseFloat(b.amount),
      dueDate: b.due_date,
      status: b.status,
      type: 'bill'
    }));

    const violationItems = violationsResult.rows.map(v => ({
      id: v.id,
      billNumber: v.bill_number || `VR - ${v.id.toString().padStart(2, '0')}`,
      billType: v.bill_type,
      billingPeriod: v.billing_period || 'Violation',
      amount: parseFloat(v.amount) || 0,
      dueDate: v.due_date,
      status: v.status,
      type: 'violation'
    }));

    const allItems = [...bills, ...violationItems];
    const totalUnpaid = allItems.reduce((sum, item) => sum + item.amount, 0);

    res.json({
      bills: allItems,
      totalUnpaid
    });
  } catch (error) {
    console.error('Error fetching unpaid items:', error);
    res.status(500).json({ error: error.message, bills: [], totalUnpaid: 0 });
  }
});

// ============ PROCESS MULTI-ITEM PAYMENT ============
router.post('/multi', validate(paymentMultiSchema), async (req, res) => {
   try {
     const { lot_number, resident_name, amount, payment_method, items } = req.validatedBody;
     const authUser = req.jwtUser || req.authUser;
     
     if (!lot_number || !amount || !items || !Array.isArray(items) || items.length === 0) {
       return res.status(400).json({ error: 'Missing required fields: lot_number, amount, and items' });
     }

     if (!authUser || !['admin', 'staff', 'homeowner'].includes(authUser.role)) {
       return res.status(403).json({ error: 'Not authorized to submit payments' });
     }

     let ref;
     if (authUser.role === 'homeowner') {
       const homeownerResult = await pool.query(
         'SELECT id, block, lot_number FROM homeowners WHERE id = $1 AND status = $2',
         [authUser.id, 'active']
       );
       const homeowner = homeownerResult.rows[0];
       if (!homeowner || String(homeowner.lot_number) !== String(lot_number)) {
         return res.status(403).json({ error: 'You can only pay for your own account' });
       }
       ref = { homeownerId: homeowner.id, block: homeowner.block };
     } else {
       ref = await getHomeownerRef(lot_number);
     }
     if (!ref.homeownerId) {
       return res.status(404).json({ error: 'Homeowner account not found' });
     }

     const paymentDate = new Date().toISOString().split('T')[0];
     // Resolve every item against the selected homeowner; never trust client amounts.
     const selectedItems = new Set();
     for (const item of items) {
       if (!['bill', 'violation'].includes(item.type) || !item.billId || !Number.isInteger(Number(item.billId))) {
         return res.status(400).json({ error: 'Each payment item must reference a valid bill or violation' });
       }
       const itemKey = `${item.type}:${Number(item.billId)}`;
       if (selectedItems.has(itemKey)) {
         return res.status(400).json({ error: 'Duplicate payment items are not allowed' });
       }
       selectedItems.add(itemKey);
       const itemResult = item.type === 'bill'
         ? await pool.query(
             `SELECT amount, penalty_amount AS additional_amount FROM bills
              WHERE id = $1 AND homeowner_id = $2 AND deleted_at IS NULL
                AND LOWER(status) IN ('pending', 'unpaid', 'overdue', 'partially_paid')`,
             [Number(item.billId), ref.homeownerId]
           )
         : await pool.query(
             `SELECT penalty AS amount, 0 AS additional_amount FROM violations
              WHERE id = $1 AND homeowner_id = $2 AND deleted_at IS NULL
                AND LOWER(status) NOT IN ('paid', 'resolved')`,
             [Number(item.billId), ref.homeownerId]
           );
       if (itemResult.rows.length === 0) {
         return res.status(400).json({ error: `Selected ${item.type} is unavailable or does not belong to this homeowner` });
       }
       item.amount = parseFloat(itemResult.rows[0].amount || 0) + parseFloat(itemResult.rows[0].additional_amount || 0);
     }
     const totalAmount = items.reduce((sum, i) => sum + parseFloat(i.amount), 0);
     if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
       return res.status(400).json({ error: 'Payment amount must be greater than zero' });
     }

     const billIds = items.filter(item => item.type === 'bill').map(item => Number(item.billId));
     const violationIds = items.filter(item => item.type === 'violation').map(item => Number(item.billId));
     const client = await pool.connect();
     let payment;
     try {
       await client.query('BEGIN');
       await client.query(
         `UPDATE payments SET status = 'cancelled'
          WHERE homeowner_id = $1 AND status = 'pending' AND id IN (
            SELECT payment_id FROM payment_items
            WHERE (item_type = 'bill' AND item_id = ANY($2))
               OR (item_type = 'violation' AND item_id = ANY($3))
          )`,
         [ref.homeownerId, billIds, violationIds]
       );

       const result = await client.query(
         `INSERT INTO payments (homeowner_id, amount, payment_date, payment_method, status, payment_type)
          VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
         [ref.homeownerId, totalAmount, paymentDate, payment_method || 'Cash', 'pending', 'multi_payment']
       );
       payment = result.rows[0];

       for (const item of items) {
         await client.query(
           'INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied) VALUES ($1, $2, $3, $4)',
           [payment.id, item.type, Number(item.billId), item.amount]
         );
       }
       await client.query('COMMIT');
     } catch (error) {
       await client.query('ROLLBACK');
       throw error;
     } finally {
       client.release();
     }

     const paymentId = payment.id;

        // PAYMONGO INTEGRATION
        if (payment_method === 'GCash' || payment_method === 'Paymongo') {
           try {
             const fetch = (await import('node-fetch')).default;
             const paymongoSecret = process.env.PAYMONGO_SECRET_KEY;
             
             if (paymongoSecret) {
               const encodedKey = Buffer.from(paymongoSecret + ':').toString('base64');
               
               const lineItems = items.map(item => ({
                 currency: 'PHP',
                 amount: Math.round(parseFloat(item.amount) * 100),
                 description: item.billType || 'Bill',
                 name: item.billNumber || 'Association Dues',
                 quantity: 1
               }));
               
                const rawOrigin = req.body?.origin || req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : null) || process.env.FRONTEND_URL || 'http://localhost:5173';
                const frontendBaseUrl = rawOrigin.replace(/\/+$/, '');
                // Route callback through frontend proxy (e.g. https://devtunnel/api/payments/paymongo-success/...) to preserve HTTPS without ERR_SSL_PROTOCOL_ERROR
                const returnGatewayUrl = process.env.BACKEND_URL || frontendBaseUrl;
                const encodedFrontend = encodeURIComponent(frontendBaseUrl);
               const response = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
                 method: 'POST',
                 headers: {
                   'Content-Type': 'application/json',
                   'Authorization': 'Basic ' + encodedKey
                 },
                 body: JSON.stringify({
                   data: {
                     attributes: {
                       billing: { name: resident_name },
                       send_email_receipt: false,
                       show_description: true,
                       show_line_items: true,
                       line_items: lineItems,
                        payment_method_types: ['gcash'],
                        success_url: `${returnGatewayUrl}/api/payments/paymongo-success/${paymentId}?origin=${encodedFrontend}`,
                        cancel_url: `${frontendBaseUrl}/bills?payment_cancelled=true`,
                       description: `Payment for ${items.map(i => i.billType || i.billNumber || 'Bill').join(', ')}`,
                       reference_number: paymentId.toString()
                     }
                   }
                 })
               });
               
               const pmData = await response.json();
               
               if (response.ok && pmData.data && pmData.data.attributes && pmData.data.attributes.checkout_url) {
                  const checkoutUrl = pmData.data.attributes.checkout_url;
                  const sessionId = pmData.data.id;
                  
                  await pool.query('UPDATE payments SET paymongo_checkout_session_id = $1 WHERE id = $2', [sessionId, paymentId]);
                  
                  return res.json({
                    success: true,
                    payment,
                    message: 'Redirecting to Paymongo...',
                    checkoutUrl: checkoutUrl
                  });
               } else {
                  console.error("Paymongo Error:", pmData);
                  await pool.query("UPDATE payments SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [paymentId]);
                  return res.status(502).json({
                    error: pmData?.errors?.[0]?.detail || 'Failed to initialize PayMongo checkout gateway.'
                  });
               }
             } else {
               await pool.query("UPDATE payments SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [paymentId]);
               return res.status(500).json({ error: 'PAYMONGO_SECRET_KEY is not configured on the server.' });
             }
           } catch (err) {
              console.error("Paymongo fetch error:", err);
              await pool.query("UPDATE payments SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [paymentId]);
              return res.status(500).json({ error: 'Payment gateway communication error: ' + err.message });
           }
        }

         await broadcastToAdminsAndStaff(pool, {
           type: 'new_payment',
           title: 'New Multi-Item Payment',
           message: `A new payment of ₱${totalAmount} has been received from Lot ${ref.block || 'N/A'}-${lot_number || 'N/A'}. Status: pending.`,
           relatedId: paymentId,
           relatedType: 'payment',
           actorName: authUser?.username || 'System'
         });
      
     if (io) io.emit('dashboard_update');
     res.json({
       success: true,
       payment,
       message: 'Payment submitted successfully! Awaiting verification.'
     });
  } catch (error) {
    console.error('Error processing multi-item payment:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ TRIGGER PAYMONGO VERIFICATION ============
router.post('/:id/verify-paymongo', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM payments WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    
    const payment = result.rows[0];
    const accessError = authorizePaymentAccess(req, res, payment);
    if (accessError) return;
    
    if (payment.status === 'paid') {
      const itemCountResult = await pool.query(
        'SELECT COUNT(*) as count FROM payment_items WHERE payment_id = $1',
        [id]
      );
      return res.json({
        status: 'paid',
        message: 'Payment already verified',
        itemCount: parseInt(itemCountResult.rows[0]?.count || 0)
      });
    }
    
    if (!payment.paymongo_checkout_session_id) {
      return res.status(400).json({ error: 'No PayMongo session found for this payment' });
    }
    
    const paymongoSecret = process.env.PAYMONGO_SECRET_KEY;
    if (!paymongoSecret) {
      return res.status(500).json({ error: 'Payment gateway not configured' });
    }
    
    const fetch = (await import('node-fetch')).default;
    const encodedKey = Buffer.from(paymongoSecret + ':').toString('base64');
    const response = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${payment.paymongo_checkout_session_id}`, {
      headers: {
        'Authorization': 'Basic ' + encodedKey
      }
    });
    
    const pmData = await response.json();
    
    if (!response.ok || !pmData.data || !pmData.data.attributes) {
      return res.status(400).json({ error: 'Failed to verify payment with PayMongo' });
    }
    
    const sessionStatus = pmData.data.attributes.status;
    const payments = pmData.data.attributes.payments || [];
    const isPaid = sessionStatus === 'paid' || pmData.data.attributes.payment_intent?.attributes?.status === 'succeeded' || payments.some(p => p.attributes.status === 'paid');
    
    console.log(`[PayMongo Verify] Session: ${payment.paymongo_checkout_session_id}`);
    console.log(`[PayMongo Verify] sessionStatus: ${sessionStatus}`);
    console.log(`[PayMongo Verify] intentStatus: ${pmData.data.attributes.payment_intent?.attributes?.status}`);
    console.log(`[PayMongo Verify] paymentsStatus: ${payments.map(p => p.attributes.status).join(',')}`);
    console.log(`[PayMongo Verify] isPaid: ${isPaid}`);

    if (isPaid) {
      const client = await pool.connect();
      const paymentDate = new Date().toISOString().split('T')[0];
      
      let feeAmount = null;
      let netAmount = null;
      let paymongoPaymentId = null;
      if (payments.length > 0) {
        const primaryPayment = payments[0];
        paymongoPaymentId = primaryPayment.id || null;
        if (primaryPayment.attributes) {
          if (typeof primaryPayment.attributes.fee === 'number') {
            feeAmount = primaryPayment.attributes.fee / 100;
          }
          if (typeof primaryPayment.attributes.net_amount === 'number') {
            netAmount = primaryPayment.attributes.net_amount / 100;
          }
        }
      }

      try {
        await client.query('BEGIN');
        
        await client.query(
          `UPDATE payments 
           SET status = 'paid', 
               approved_date = $1, 
               paymongo_fee_amount = COALESCE($2, paymongo_fee_amount),
               paymongo_net_amount = COALESCE($3, paymongo_net_amount, amount),
               paymongo_payment_id = COALESCE($4, paymongo_payment_id),
               updated_at = CURRENT_TIMESTAMP 
           WHERE id = $5`,
          [paymentDate, feeAmount, netAmount, paymongoPaymentId, id]
        );
        
        const itemRows = await client.query(
          'SELECT item_type, item_id, amount_applied FROM payment_items WHERE payment_id = $1',
          [id]
        );
        
        const billIds = itemRows.rows.filter(r => r.item_type === 'bill').map(r => r.item_id);
        
        if (billIds.length > 0) {
          const billRows = await client.query(
            `SELECT id, status, amount FROM bills WHERE id = ANY($1) FOR UPDATE`,
            [billIds]
          );
          
          const isPartial = parseFloat(payment.amount) < parseFloat(billRows.rows.reduce((sum, b) => sum + parseFloat(b.amount), 0));
          
          if (isPartial) {
            await client.query(
              `UPDATE bills SET status = 'partially_paid', payment_method = $1, date_paid = $2, amount_paid = $3, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($4)`,
              ['GCash', paymentDate, payment.amount, billIds]
            );
          } else {
            await client.query(
              `UPDATE bills SET status = 'paid', payment_method = $1, date_paid = $2, amount_paid = amount, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($3)`,
              ['GCash', paymentDate, billIds]
            );
          }
        }

        await markViolationItemsAsPaid(client, id, 'GCash', paymentDate);
        
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error marking payment as paid:', error);
        return res.status(500).json({ error: 'Failed to update payment status' });
      } finally {
        client.release();
      }
      
      const itemCountResult = await pool.query(
        'SELECT COUNT(*) as count FROM payment_items WHERE payment_id = $1',
        [id]
      );
      
      if (io) io.emit('dashboard_update');
      return res.json({
        status: 'paid',
        message: 'Payment verified successfully',
        itemCount: parseInt(itemCountResult.rows[0]?.count || 0)
      });
    }
    
    return res.json({
      status: 'pending',
      message: 'Payment not yet completed on PayMongo'
    });
  } catch (error) {
    console.error('PayMongo verification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ PAYMONGO WEBHOOK HANDLER ============
// Official PayMongo server-to-server webhook ingestion endpoint
router.post('/paymongo/webhook', async (req, res) => {
  try {
    const payload = req.body;
    const eventType = payload?.data?.attributes?.type;
    const eventData = payload?.data?.attributes?.data;

    console.log(`[PayMongo Webhook] Received event: ${eventType}`);

    if (eventType === 'checkout_session.payment.paid' || eventType === 'payment.paid') {
      const checkoutSessionId = eventData?.id || eventData?.attributes?.checkout_session_id;
      const paymentIntent = eventData?.attributes?.payment_intent;
      const primaryPayment = eventData?.attributes?.payments?.[0];
      const paymongoPaymentId = primaryPayment?.id || null;
      const feeAmount = primaryPayment?.attributes?.fee ? parseFloat((primaryPayment.attributes.fee / 100).toFixed(2)) : 0;
      const netAmount = primaryPayment?.attributes?.net_amount ? parseFloat((primaryPayment.attributes.net_amount / 100).toFixed(2)) : null;

      // Find payment record by checkout session ID
      if (checkoutSessionId) {
        const paymentRes = await pool.query(
          `SELECT * FROM payments WHERE paymongo_checkout_session_id = $1 LIMIT 1`,
          [checkoutSessionId]
        );

        if (paymentRes.rows.length > 0) {
          const payment = paymentRes.rows[0];
          if (payment.status !== 'paid') {
            await pool.query(
              `UPDATE payments 
               SET status = 'paid',
                   approved_date = CURRENT_TIMESTAMP,
                   payment_date = CURRENT_TIMESTAMP,
                   paymongo_fee_amount = COALESCE($1, paymongo_fee_amount),
                   paymongo_net_amount = COALESCE($2, paymongo_net_amount, amount),
                   paymongo_payment_id = COALESCE($3, paymongo_payment_id)
               WHERE id = $4`,
              [feeAmount, netAmount, paymongoPaymentId, payment.id]
            );

            // Update associated bill status if applicable
            const itemsRes = await pool.query(
              `SELECT * FROM payment_items WHERE payment_id = $1`,
              [payment.id]
            );

            for (const item of itemsRes.rows) {
              if (item.item_type === 'bill') {
                await pool.query(
                  `UPDATE bills 
                   SET status = 'paid', 
                       date_paid = CURRENT_TIMESTAMP, 
                       payment_method = 'PayMongo' 
                   WHERE id = $1`,
                  [item.item_id]
                );
              } else if (item.item_type === 'violation') {
                await pool.query(
                  `UPDATE violations 
                   SET status = 'paid', 
                       date_settled = CURRENT_TIMESTAMP 
                   WHERE id = $1`,
                  [item.item_id]
                );
              }
            }

            if (io) {
              io.emit('dashboard_update');
              io.emit('payment_success', { paymentId: payment.id, homeownerId: payment.homeowner_id });
            }

            console.log(`[PayMongo Webhook] Successfully marked payment ${payment.id} as PAID.`);
          }
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[PayMongo Webhook Error]:', err.message);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ============ PAYMONGO SUCCESS HANDLER ============
router.get('/paymongo-success/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const origin = req.headers.origin || req.headers.referer;
    const host = req.get('x-forwarded-host') || req.get('host') || ('localhost:' + (process.env.PORT || 3001));
    const protocol = req.get('x-forwarded-proto') || req.protocol || 'http';
    let frontendUrl = req.query.origin ? decodeURIComponent(req.query.origin) : (protocol + '://' + host);
    if (!req.query.origin && origin) {
      try {
        const parsed = new URL(origin);
        frontendUrl = `${parsed.protocol}//${parsed.host}`;
      } catch (e) {
        // fallback
      }
    }
    frontendUrl = frontendUrl.replace(/\/+$/, '');
    
    const paymentResult = await pool.query('SELECT * FROM payments WHERE id = $1', [paymentId]);
    
    if (paymentResult.rows.length === 0) {
      return res.redirect(`${frontendUrl}/bills?payment_error=true`);
    }
    
    const payment = paymentResult.rows[0];
    
    if (payment.status === 'paid') {
      return res.redirect(`${frontendUrl}/bills?payment_success=true&payment_id=${paymentId}`);
    }
    
    if (!payment.paymongo_checkout_session_id) {
      return res.redirect(`${frontendUrl}/bills?payment_error=true`);
    }
    
    const paymongoSecret = process.env.PAYMONGO_SECRET_KEY;
    if (!paymongoSecret) {
      return res.redirect(`${frontendUrl}/bills?payment_error=true`);
    }
    
    const fetch = (await import('node-fetch')).default;
    const encodedKey = Buffer.from(paymongoSecret + ':').toString('base64');
    const response = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${payment.paymongo_checkout_session_id}`, {
      headers: {
        'Authorization': 'Basic ' + encodedKey
      }
    });
    
    const pmData = await response.json();
    
    if (!response.ok || !pmData.data || !pmData.data.attributes) {
      return res.redirect(`${frontendUrl}/bills?payment_error=true`);
    }
    
    const sessionStatus = pmData.data.attributes.status;
    const payments = pmData.data.attributes.payments || [];
    const isPaid = sessionStatus === 'paid' || pmData.data.attributes.payment_intent?.attributes?.status === 'succeeded' || payments.some(p => p.attributes.status === 'paid');
    
    if (isPaid) {
      const client = await pool.connect();
      const paymentDate = new Date().toISOString().split('T')[0];
      
      let feeAmount = null;
      let netAmount = null;
      let paymongoPaymentId = null;
      if (payments.length > 0) {
        const primaryPayment = payments[0];
        paymongoPaymentId = primaryPayment.id || null;
        if (primaryPayment.attributes) {
          if (typeof primaryPayment.attributes.fee === 'number') {
            feeAmount = primaryPayment.attributes.fee / 100;
          }
          if (typeof primaryPayment.attributes.net_amount === 'number') {
            netAmount = primaryPayment.attributes.net_amount / 100;
          }
        }
      }

      try {
        await client.query('BEGIN');
        
        await client.query(
          `UPDATE payments 
           SET status = 'paid', 
               approved_date = $1, 
               paymongo_fee_amount = COALESCE($2, paymongo_fee_amount),
               paymongo_net_amount = COALESCE($3, paymongo_net_amount, amount),
               paymongo_payment_id = COALESCE($4, paymongo_payment_id),
               updated_at = CURRENT_TIMESTAMP 
           WHERE id = $5`,
          [paymentDate, feeAmount, netAmount, paymongoPaymentId, paymentId]
        );
        
        const itemRows = await client.query(
          'SELECT item_type, item_id, amount_applied FROM payment_items WHERE payment_id = $1',
          [paymentId]
        );
        
        const billIds = itemRows.rows.filter(r => r.item_type === 'bill').map(r => r.item_id);
        
        if (billIds.length > 0) {
          const billRows = await client.query(
            `SELECT id, status, amount FROM bills WHERE id = ANY($1) FOR UPDATE`,
            [billIds]
          );
          
          const isPartial = parseFloat(payment.amount) < parseFloat(billRows.rows.reduce((sum, b) => sum + parseFloat(b.amount), 0));
          
          if (isPartial) {
            await client.query(
              `UPDATE bills SET status = 'partially_paid', payment_method = $1, date_paid = $2, amount_paid = $3, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($4)`,
              ['GCash', paymentDate, payment.amount, billIds]
            );
          } else {
            await client.query(
              `UPDATE bills SET status = 'paid', payment_method = $1, date_paid = $2, amount_paid = amount, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($3)`,
              ['GCash', paymentDate, billIds]
            );
          }
        }

        await markViolationItemsAsPaid(client, paymentId, 'GCash', paymentDate);
        
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error marking payment as paid:', error);
      } finally {
        client.release();
      }
      
      return res.redirect(`${frontendUrl}/bills?payment_success=true&payment_id=${paymentId}`);
    }
    
    return res.redirect(`${frontendUrl}/bills?payment_error=true`);
  } catch (error) {
    console.error('PayMongo success handler error:', error);
    return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/payment?payment_success=false`);
  }
});

// ============ VERIFY PAYMENT (Admin) ============
router.post('/:id/verify', async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can verify payments' });
  }

  const client = await pool.connect();
  const paymentDate = new Date().toISOString().split('T')[0];

  try {
    await client.query('BEGIN');

    const paymentResult = await client.query(
      'SELECT * FROM payments WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );
    if (paymentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Payment not found' });
    }

    const currentPayment = paymentResult.rows[0];
    if (currentPayment.status === 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Payment is already verified/paid' });
    }
    if (currentPayment.status === 'rejected') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Payment is already rejected' });
    }

    const paymentMethod = currentPayment.payment_method || 'Cash';

    await client.query(
      `UPDATE payments SET status = 'paid', approved_date = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [paymentDate, req.params.id]
    );

    const itemRows = await client.query(
      'SELECT item_type, item_id, amount_applied FROM payment_items WHERE payment_id = $1',
      [currentPayment.id]
    );

    const billIds = itemRows.rows.filter(r => r.item_type === 'bill').map(r => r.item_id);

    if (billIds.length > 0) {
      const billRows = await client.query(
        `SELECT id, status, amount FROM bills WHERE id = ANY($1) FOR UPDATE`,
        [billIds]
      );

      for (const bill of billRows.rows) {
        if (bill.status !== 'pending' && bill.status !== 'unpaid') {
          await client.query('ROLLBACK');
          return res.status(400).json({
            error: `Bill ${bill.id} is already in status '${bill.status}' and cannot be marked as paid`
          });
        }
      }

      const isPartial = parseFloat(currentPayment.amount) < parseFloat(billRows.rows.reduce((sum, b) => sum + parseFloat(b.amount), 0));
      
      if (isPartial) {
        await client.query(
          `UPDATE bills SET status = 'partially_paid', payment_method = $1, date_paid = $2, amount_paid = $3, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($4)`,
          [paymentMethod, paymentDate, currentPayment.amount, billIds]
        );
      } else {
        await client.query(
          `UPDATE bills SET status = 'paid', payment_method = $1, date_paid = $2, amount_paid = amount, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($3)`,
          [paymentMethod, paymentDate, billIds]
        );
      }
    }

    await markViolationItemsAsPaid(client, req.params.id, paymentMethod, paymentDate);

    await client.query('COMMIT');

    const homeownerResult = await client.query(
      'SELECT id FROM homeowners WHERE id = $1 LIMIT 1',
      [currentPayment.homeowner_id]
    );
    if (homeownerResult.rows.length > 0) {
      await createNotification(client, {
        userId: homeownerResult.rows[0].id,
        type: 'payment',
        title: 'Payment Verified',
        message: `Your payment of ${paymentMethod} ${parseFloat(currentPayment.amount).toFixed(2)} has been verified.`,
        relatedId: currentPayment.id,
        relatedType: 'payment'
      });
    }

    try {
      await broadcastToAdminsAndStaff(pool, {
        type: 'payment_verified',
        title: 'Payment Verified',
        message: `Payment of ${paymentMethod} ${parseFloat(currentPayment.amount).toFixed(2)} has been verified. (by ${authUser?.username || 'System'})`,
        relatedId: currentPayment.id,
        relatedType: 'payment',
        actorName: authUser?.username || 'System'
      });
    } catch (notifError) {
      console.error('Failed to create admin/staff notification:', notifError.message);
    }

    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Payment verified successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error verifying payment:', error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// ============ REJECT PAYMENT (Admin) ============
router.post('/:id/reject', async (req, res) => {
  const authUser = req.jwtUser;
  if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can reject payments' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const paymentResult = await client.query(
      'SELECT * FROM payments WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );
    if (paymentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Payment not found' });
    }

    const currentPayment = paymentResult.rows[0];
    if (currentPayment.status === 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot reject a verified/paid payment' });
    }
    if (currentPayment.status === 'rejected') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Payment is already rejected' });
    }

    await client.query(
      `UPDATE payments SET status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [req.params.id]
    );

    await client.query('COMMIT');

    const homeownerResult = await client.query(
      'SELECT id FROM homeowners WHERE id = $1 LIMIT 1',
      [currentPayment.homeowner_id]
    );
    if (homeownerResult.rows.length > 0) {
      await createNotification(client, {
        userId: homeownerResult.rows[0].id,
        type: 'payment',
        title: 'Payment Rejected',
        message: `Your payment of ${parseFloat(currentPayment.amount).toFixed(2)} has been rejected. Please contact the admin office.`,
        relatedId: currentPayment.id,
        relatedType: 'payment'
      });
    }

    try {
      await broadcastToAdminsAndStaff(pool, {
        type: 'payment_rejected',
        title: 'Payment Rejected',
        message: `Payment of ${parseFloat(currentPayment.amount).toFixed(2)} has been rejected. (by ${authUser?.username || 'System'})`,
        relatedId: currentPayment.id,
        relatedType: 'payment',
        actorName: authUser?.username || 'System'
      });
    } catch (notifError) {
      console.error('Failed to create admin/staff notification:', notifError.message);
    }

    if (io) io.emit('dashboard_update');
    res.json({ success: true, message: 'Payment rejected successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error rejecting payment:', error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// ============ GET PENDING PAYMENTS ============
router.get('/pending', requireAdminOrStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.homeowner_id, p.amount, p.payment_date,
              p.payment_method, p.status, p.payment_type,
              h.lot_number, h.block, h.full_name AS resident_name
       FROM payments p
       JOIN homeowners h ON p.homeowner_id = h.id
       WHERE p.status = $1 
       ORDER BY p.id DESC`,
      ['pending']
    );

    const expandedItems = [];
    for (const payment of result.rows) {
      const itemRows = await pool.query(
        'SELECT item_type, item_id FROM payment_items WHERE payment_id = $1',
        [payment.id]
      );

      for (const item of itemRows.rows) {
        const ref = item.item_type === 'bill'
          ? `B - ${item.item_id.toString().padStart(2, '0')}`
          : `V - ${item.item_id.toString().padStart(2, '0')}`;

        expandedItems.push({
          paymentId: payment.id,
          id: `${payment.id}-${ref}`,
          lotNumber: payment.lot_number,
          block: payment.block || null,
          residentName: payment.resident_name,
          totalAmount: parseFloat(payment.amount),
          paymentDate: payment.payment_date,
          paymentMethod: payment.payment_method,
          status: payment.status,
          paymentType: payment.payment_type,
          itemType: item.item_type,
          itemReference: ref,
          amount: parseFloat(payment.amount),
        });
      }

      if (itemRows.rows.length === 0) {
        expandedItems.push({
          paymentId: payment.id,
          id: `${payment.id}-unknown`,
          lotNumber: payment.lot_number,
          block: payment.block || null,
          residentName: payment.resident_name,
          totalAmount: parseFloat(payment.amount),
          paymentDate: payment.payment_date,
          paymentMethod: payment.payment_method,
          status: payment.status,
          paymentType: payment.payment_type,
          itemType: 'unknown',
          itemReference: null,
          amount: parseFloat(payment.amount),
        });
      }
    }

    res.json(expandedItems);
  } catch (error) {
    console.error('Error fetching pending payments:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET OUTSTANDING BALANCE FOR HOMEOWNER ============
router.get('/outstanding/:lotNumber', async (req, res) => {
  try {
    const { lotNumber } = req.params;
    const accessError = await assertHomeownerAccess(req, res, lotNumber);
    if (accessError) return accessError;

    const authUser = req.jwtUser || req.authUser;
    const homeowner = authUser?.role === 'homeowner'
      ? (await pool.query('SELECT id, lot_number FROM homeowners WHERE id = $1', [authUser.id])).rows[0]
      : await getHomeownerByLotBlock(lotNumber, null, null);
    if (!homeowner) {
      return res.json({
        lotNumber,
        bills: [],
        totalOutstanding: 0
      });
    }

    const billsResult = await pool.query(
      `SELECT b.id, b.bill_reference, b.bill_type, b.billing_period, b.amount, b.due_date, b.status,
              b.date_paid, b.payment_method, b.amount_paid
        FROM bills b
        WHERE b.homeowner_id = $1 AND b.status IN ('pending', 'unpaid', 'overdue', 'partially_paid') AND b.deleted_at IS NULL
        AND b.bill_type::text NOT IN ('Violation', 'Violations', 'Violation Penalty', 'Penalty', 'Fine')
        AND (b.bill_type IS NULL OR (b.bill_type::text NOT ILIKE '%violation%' AND b.bill_type::text NOT ILIKE '%penalty%' AND b.bill_type::text NOT ILIKE '%fine%'))
        ORDER BY b.due_date ASC`,
      [homeowner.id]
    );

    const totalOutstanding = billsResult.rows.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0);

    res.json({
      lotNumber,
      bills: billsResult.rows.map(b => ({
        id: b.id,
        billNumber: b.bill_reference || `B - ${b.id.toString().padStart(2, '0')}`,
        billType: b.bill_type,
        billingPeriod: b.billing_period,
        amount: parseFloat(b.amount),
        dueDate: b.due_date,
        status: b.status,
        datePaid: b.date_paid,
        paymentMethod: b.payment_method,
        amountPaid: b.amount_paid ? parseFloat(b.amount_paid) : null,
        type: 'bill'
      })),
      totalOutstanding
    });
  } catch (error) {
    console.error('Error fetching outstanding balance:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET PAYMENT BY ID ============
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT p.*, h.lot_number, h.block, h.full_name AS resident_name
       FROM payments p
       JOIN homeowners h ON p.homeowner_id = h.id
       WHERE p.id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    const p = result.rows[0];
    const accessError = authorizePaymentAccess(req, res, p);
    if (accessError) return;
    const itemCountResult = await pool.query(
      'SELECT COUNT(*) as count FROM payment_items WHERE payment_id = $1',
      [id]
    );
    res.json({
      id: p.id,
      amount: parseFloat(p.amount),
      paymentDate: p.payment_date,
      paymentMethod: p.payment_method,
      status: p.status,
      approvedDate: p.approved_date,
      paymentType: p.payment_type,
      isOnlinePayment: p.payment_type === 'online_payment',
      paymongoCheckoutSessionId: p.paymongo_checkout_session_id || null,
      paymongoPaymentId: p.paymongo_payment_id || null,
      paymongoReferenceNumber: p.paymongo_reference_number || null,
      paymongoNetAmount: p.paymongo_net_amount ? parseFloat(p.paymongo_net_amount) : null,
      paymongoFeeAmount: p.paymongo_fee_amount ? parseFloat(p.paymongo_fee_amount) : null,
      grossAmount: parseFloat(p.amount),
      homeownerId: p.homeowner_id,
      residentName: p.resident_name,
      lotNumber: p.lot_number,
      block: p.block,
      itemCount: parseInt(itemCountResult.rows[0]?.count || 0)
    });
  } catch (error) {
    console.error('Error fetching payment by ID:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
