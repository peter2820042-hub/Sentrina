import express from 'express';
import db from '../config/db.js';
import { requireAdminOrStaff } from '../middlewares/auth.js';
import { io } from '../socket.js';

const router = express.Router();

/**
 * POST /api/bills/notify-all-unpaid
 * Queries all active, unpaid bills regardless of due date,
 * saves in-app notification records, emits Socket.io update,
 * and simulates sending payment reminder notifications to each homeowner.
 */
router.post('/notify-all-unpaid', requireAdminOrStaff, async (req, res) => {
  const client = await db.connect();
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

    // Insert notifications and simulate communication dispatch for every individual unpaid bill
    for (const bill of unpaidBills) {
      const name = bill.full_name || `${bill.first_name || ''} ${bill.last_name || ''}`.trim() || 'Homeowner';
      const formattedDate = bill.due_date ? new Date(bill.due_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'immediate';
      const formattedAmount = Number(bill.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 });
      const ref = bill.bill_reference || `B - ${String(bill.bill_id).padStart(2, '0')}`;
      
      const title = `Payment Reminder: ${bill.bill_type || 'Unpaid Bill'}`;
      const message = `${ref} (${bill.bill_type || 'Assessment'}): Outstanding balance of ₱${formattedAmount} for Blk ${bill.block || '-'} Lot ${bill.lot_number || '-'} is due on ${formattedDate}.`;

      // 1. Insert notification record (safe with conflict update)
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

      // 2. Simulated external notification log (SMS / Email gateway)
      console.log(`[MANUAL NOTIFY] Reminder sent to ${name} (${bill.email || bill.phone || 'No direct contact'}) - Ref: ${ref} (${bill.bill_type})`);
    }

    // 3. Log to audit_logs
    await client.query(`
      INSERT INTO audit_logs (user_id, user_role, user_name, action, module, status, description, created_at)
      VALUES ($1, $2, $3, 'BROADCAST_PAYMENT_REMINDERS', 'BILLING', 'SUCCESS', $4, NOW())
    `, [
      req.user?.id || null,
      req.user?.role || 'admin',
      req.user?.username || 'Admin',
      `Broadcasted payment reminder notices for ${unpaidBills.length} unpaid bill statement(s)`
    ]);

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
      message: 'Failed to broadcast reminders. Please try again later.'
    });
  } finally {
    client.release();
  }
});

export default router;

