import cron from 'node-cron';
import db from '../config/db.js';
import { io } from '../socket.js';

/**
 * Multi-Stage Billing Reminder Cron Job
 * Runs every day at 8:00 AM (0 8 * * *).
 * Scans for 'unpaid', 'pending', or 'overdue' bills and calculates the exact
 * calendar difference in days between due_date and CURRENT_DATE.
 *
 * Targets:
 * - Exactly 15 Days Before: Early Reminder
 * - Exactly 7 Days Before: Follow-up Reminder
 * - Exactly 3 Days Before: Urgent Reminder
 * - Exactly 0 Days (Due Today): Due Today Alert
 */
export function startBillingReminderCron() {
  // Schedule daily at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON 08:00 AM] Scanning database for scheduled payment reminders (15, 7, 3, 0 days)...');
    await runStageReminders();
  });

  console.log('[Cron] Multi-stage billing reminder cron scheduled at 8:00 AM daily (15d, 7d, 3d, 0d)');
}

export async function runStageReminders() {
  try {
    // PostgreSQL date math: (DATE(b.due_date) - CURRENT_DATE)
    const query = `
      SELECT 
        b.id AS bill_id,
        b.bill_reference,
        b.amount,
        b.bill_type,
        b.due_date,
        b.billing_period,
        (DATE(b.due_date) - CURRENT_DATE) AS days_remaining,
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
      WHERE LOWER(b.status) IN ('unpaid', 'pending')
        AND b.deleted_at IS NULL
        AND LOWER(h.status) = 'active'
        AND (DATE(b.due_date) - CURRENT_DATE) IN (15, 7, 3, 0);
    `;

    const { rows } = await db.query(query);

    if (rows.length === 0) {
      console.log('[CRON 08:00 AM] No bills matched the 15, 7, 3, or 0-day target intervals today.');
      return { count: 0 };
    }

    let notificationsCreated = 0;

    for (const bill of rows) {
      const days = Number(bill.days_remaining);
      const name = bill.full_name || `${bill.first_name || ''} ${bill.last_name || ''}`.trim() || 'Resident';
      const formattedAmount = Number(bill.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 });
      const formattedDate = new Date(bill.due_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

      let title = '';
      let message = '';
      let reminderType = '';

      switch (days) {
        case 15:
          title = 'Early Reminder: Upcoming Subdivision Assessment';
          message = `Hello ${name}, an early reminder that your ${bill.bill_type || 'assessment'} of ₱${formattedAmount} for Blk ${bill.block || '-'} Lot ${bill.lot_number || '-'} is due in 15 days (${formattedDate}).`;
          reminderType = 'REMINDER_STAGE_15_DAYS';
          break;

        case 7:
          title = 'Follow-up Reminder: 1 Week Remaining';
          message = `Notice: You have 7 days remaining to settle your ${bill.bill_type || 'assessment'} of ₱${formattedAmount} due on ${formattedDate}.`;
          reminderType = 'REMINDER_STAGE_7_DAYS';
          break;

        case 3:
          title = 'Urgent Reminder: Final Notice Before Due Date';
          message = `Urgent warning: Your bill for ${bill.bill_type || 'assessment'} of ₱${formattedAmount} is due in 3 days. Please settle promptly to prevent overdue interest or late fees.`;
          reminderType = 'REMINDER_STAGE_3_DAYS';
          break;

        case 0:
          title = 'Due Today Alert: Immediate Action Required';
          message = `Alert: Your bill of ₱${formattedAmount} for Blk ${bill.block || '-'} Lot ${bill.lot_number || '-'} is DUE TODAY (${formattedDate}). Late fees may apply if unsettled by end of business day.`;
          reminderType = 'REMINDER_STAGE_0_DUE_TODAY';
          break;
      }

      // 1. Simulated External Dispatch Log
      console.log(`\n======================================================`);
      console.log(`[STAGE: ${days === 0 ? 'DUE TODAY' : days + ' DAYS BEFORE'}] ${title}`);
      console.log(`To: ${name} (Blk ${bill.block} Lot ${bill.lot_number}) | Email: ${bill.email || 'N/A'} | Phone: ${bill.phone || 'N/A'}`);
      console.log(`Message: ${message}`);
      console.log(`======================================================\n`);

      // 2. Persist in notifications table
      await db.query(`
        INSERT INTO notifications (user_id, title, message, type, related_id, related_type, status, created_at, user_type)
        VALUES ($1, $2, $3, $4, $5, $6, 'unread', NOW(), 'homeowner')
      `, [
        bill.homeowner_id,
        title,
        message,
        reminderType,
        bill.bill_id,
        'bill'
      ]);

      notificationsCreated++;
    }

    if (io) {
      io.emit('dashboard_update');
      io.emit('notification_update');
    }

    return { count: notificationsCreated };
  } catch (err) {
    console.error('[CRON ERROR] Multi-stage billing reminder failed:', err);
    return { error: err.message };
  }
}

