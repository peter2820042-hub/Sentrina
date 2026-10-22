import cron from 'node-cron';
import db from '../config/db.js';
import { io } from '../socket.js';
import { logAudit } from '../utils/helpers.js';

const FIXED_MONTHLY_DUES = 1000.00;
const FIXED_OVERDUE_PENALTY = 100.00; // Standard late fee penalty

/**
 * Enterprise-Grade Triple Sweep Billing Cron Job
 * Runs every day at 11:59 PM (59 23 * * *)
 * 
 * Performs 3 Automated Sweeps:
 * 1. Generation Sweep: Auto-creates next month's dues at month-end & Auto-deducts from credit_balance if sufficient.
 * 2. Overdue Sweep: If CURRENT_DATE > due_date and unpaid, marks as 'overdue' and applies late penalty_amount.
 * 3. Reminder Sweep: Emits real-time Socket.IO alerts for bills 15, 7, 3, and 0 days before due_date.
 */
export function startBillingReminderCron() {
  // Schedule daily at 11:59 PM
  cron.schedule('59 23 * * *', async () => {
    console.log('[ENTERPRISE CRON 11:59 PM] Starting Daily Triple-Sweep Automation...');
    await runDailyTripleSweep();
  });

  console.log('[Cron] Enterprise Triple-Sweep Billing Cron active (Scheduled at 11:59 PM daily)');
}

export async function runDailyTripleSweep() {
  const sweepResults = {
    generatedCount: 0,
    autoDeductedCount: 0,
    overdueCount: 0,
    remindersCount: 0
  };

  try {
    // =========================================================================
    // SWEEP 1: GENERATION SWEEP & AUTO-DEDUCT VIA ADVANCE CREDIT
    // =========================================================================
    // Check if tomorrow is the 1st of a new month (i.e. tonight is month-end)
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (tomorrow.getDate() === 1) {
      const nextYear = tomorrow.getFullYear();
      const nextMonth = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const nextBillingPeriod = `${nextYear}-${nextMonth}`;

      // Due date is set to the 25th of next month
      const dueDate = `${nextYear}-${nextMonth}-25`;
      const dateIssued = tomorrow.toISOString().split('T')[0];

      console.log(`[SWEEP 1: GENERATION] Month-end detected. Generating dues for ${nextBillingPeriod}...`);

      const activeHomeownersQuery = `
        SELECT id, block, lot_number, full_name, credit_balance
        FROM homeowners
        WHERE LOWER(status) = 'active'
        ORDER BY id ASC
      `;
      const { rows: homeowners } = await db.query(activeHomeownersQuery);

      for (const ho of homeowners) {
        // Check duplicate
        const dupCheck = await db.query(
          `SELECT id FROM bills WHERE homeowner_id = $1 AND bill_type = 'Monthly Dues' AND billing_period = $2 AND deleted_at IS NULL`,
          [ho.id, nextBillingPeriod]
        );

        if (dupCheck.rows.length === 0) {
          const credit = parseFloat(ho.credit_balance || 0);

          if (credit >= FIXED_MONTHLY_DUES) {
            // Transactional Auto-deduct advance payment (ACID)
            const client = await db.getClient ? await db.getClient() : null;
            if (client) {
              try {
                await client.query('BEGIN');
                const newCredit = credit - FIXED_MONTHLY_DUES;
                await client.query(`UPDATE homeowners SET credit_balance = $1 WHERE id = $2`, [newCredit, ho.id]);

                const billRes = await client.query(`
                  INSERT INTO bills (
                    homeowner_id, bill_type, billing_period, amount, penalty_amount,
                    date_issued, due_date, status, payment_method, amount_paid, date_paid
                  ) VALUES ($1, 'Monthly Dues', $2, $3, 0.00, $4, $5, 'paid', 'Advance Credit', $3, NOW())
                  RETURNING id, bill_reference
                `, [ho.id, nextBillingPeriod, FIXED_MONTHLY_DUES, dateIssued, dueDate]);

                await client.query(`
                  INSERT INTO payments (
                    homeowner_id, amount, payment_date, payment_method, status, payment_type, approved_date
                  ) VALUES ($1, $2, NOW(), 'Advance Credit', 'paid', 'advance_credit_auto_deduct', NOW())
                `, [ho.id, FIXED_MONTHLY_DUES]);

                await client.query('COMMIT');
                sweepResults.autoDeductedCount++;
                sweepResults.generatedCount++;
              } catch (txErr) {
                await client.query('ROLLBACK');
                console.error(`[SWEEP 1 TRANSACTION ERROR for homeowner ${ho.id}]:`, txErr.message);
              } finally {
                client.release();
              }
            } else {
              // Fallback query execution
              const newCredit = credit - FIXED_MONTHLY_DUES;
              await db.query(`UPDATE homeowners SET credit_balance = $1 WHERE id = $2`, [newCredit, ho.id]);
              await db.query(`
                INSERT INTO bills (
                  homeowner_id, bill_type, billing_period, amount, penalty_amount,
                  date_issued, due_date, status, payment_method, amount_paid, date_paid
                ) VALUES ($1, 'Monthly Dues', $2, $3, 0.00, $4, $5, 'paid', 'Advance Credit', $3, NOW())
              `, [ho.id, nextBillingPeriod, FIXED_MONTHLY_DUES, dateIssued, dueDate]);
              await db.query(`
                INSERT INTO payments (
                  homeowner_id, amount, payment_date, payment_method, status, payment_type, approved_date
                ) VALUES ($1, $2, NOW(), 'Advance Credit', 'paid', 'advance_credit_auto_deduct', NOW())
              `, [ho.id, FIXED_MONTHLY_DUES]);
              sweepResults.autoDeductedCount++;
              sweepResults.generatedCount++;
            }
          } else {
            // Generate standard unpaid bill
            await db.query(`
              INSERT INTO bills (
                homeowner_id, bill_type, billing_period, amount, penalty_amount,
                date_issued, due_date, status
              ) VALUES ($1, 'Monthly Dues', $2, $3, 0.00, $4, $5, 'unpaid')
            `, [ho.id, nextBillingPeriod, FIXED_MONTHLY_DUES, dateIssued, dueDate]);

            sweepResults.generatedCount++;
          }
        }
      }

      console.log(`[SWEEP 1] Generated: ${sweepResults.generatedCount}, Auto-Deducted via Credit: ${sweepResults.autoDeductedCount}`);
    }

    // =========================================================================
    // SWEEP 2: OVERDUE SWEEP & LATE PENALTY APPLICATION
    // =========================================================================
    // If CURRENT_DATE > due_date and still unpaid/pending, mark overdue and apply fixed penalty
    const overdueQuery = `
      UPDATE bills
      SET status = 'overdue',
          penalty_amount = COALESCE(penalty_amount, 0) + $1,
          updated_at = NOW()
      WHERE status IN ('unpaid', 'pending')
        AND CURRENT_DATE > DATE(due_date)
        AND deleted_at IS NULL
      RETURNING id, bill_reference, homeowner_id, amount, penalty_amount
    `;
    const overdueRes = await db.query(overdueQuery, [FIXED_OVERDUE_PENALTY]);
    sweepResults.overdueCount = overdueRes.rows.length;

    for (const b of overdueRes.rows) {
      const grandTotal = (parseFloat(b.amount || 0) + parseFloat(b.penalty_amount || 0)).toFixed(2);
      await db.query(`
        INSERT INTO notifications (user_id, title, message, type, related_id, related_type, status, created_at, user_type)
        VALUES ($1, 'Bill Overdue Notice with Late Fee', $2, 'OVERDUE_PENALTY_APPLIED', $3, 'bill', 'unread', NOW(), 'homeowner')
      `, [
        b.homeowner_id,
        `Your bill ${b.bill_reference} is now overdue. A late penalty of ₱${FIXED_OVERDUE_PENALTY.toFixed(2)} has been applied. Grand Total Due: ₱${grandTotal}.`,
        b.id
      ]);
    }
    console.log(`[SWEEP 2: OVERDUE] Marked overdue and penalized: ${sweepResults.overdueCount} bill(s).`);

    // =========================================================================
    // SWEEP 3: REMINDER SWEEP (15, 7, 3, 0 DAYS BEFORE DUE DATE)
    // =========================================================================
    const reminderQuery = `
      SELECT 
        b.id AS bill_id,
        b.bill_reference,
        b.amount,
        COALESCE(b.penalty_amount, 0) AS penalty_amount,
        b.bill_type,
        b.due_date,
        (DATE(b.due_date) - CURRENT_DATE) AS days_remaining,
        h.id AS homeowner_id,
        h.full_name,
        h.block,
        h.lot_number
      FROM bills b
      INNER JOIN homeowners h ON b.homeowner_id = h.id
      WHERE LOWER(b.status) IN ('unpaid', 'pending', 'overdue')
        AND b.deleted_at IS NULL
        AND LOWER(h.status) = 'active'
        AND (DATE(b.due_date) - CURRENT_DATE) IN (15, 7, 3, 0)
    `;
    const { rows: reminderRows } = await db.query(reminderQuery);

    for (const bill of reminderRows) {
      const days = Number(bill.days_remaining);
      const name = bill.full_name || 'Resident';
      const grandTotal = (parseFloat(bill.amount || 0) + parseFloat(bill.penalty_amount || 0)).toFixed(2);
      const formattedDate = new Date(bill.due_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

      let title = '';
      let message = '';
      let reminderType = '';

      switch (days) {
        case 15:
          title = 'Early Reminder: Upcoming Assessment in 15 Days';
          message = `Hello ${name}, reminder that your ${bill.bill_type} of ₱${grandTotal} for Blk ${bill.block} Lot ${bill.lot_number} is due in 15 days (${formattedDate}).`;
          reminderType = 'REMINDER_STAGE_15_DAYS';
          break;
        case 7:
          title = 'Follow-up Notice: 1 Week Remaining Before Due';
          message = `Notice: You have 7 days remaining to settle your ${bill.bill_type} of ₱${grandTotal} due on ${formattedDate}.`;
          reminderType = 'REMINDER_STAGE_7_DAYS';
          break;
        case 3:
          title = 'Urgent Notice: 3 Days Remaining Before Late Penalty';
          message = `Urgent warning: Your ${bill.bill_type} of ₱${grandTotal} is due in 3 days. Please settle promptly to prevent late penalty surcharge.`;
          reminderType = 'REMINDER_STAGE_3_DAYS';
          break;
        case 0:
          title = 'Due Today Alert: Immediate Action Required';
          message = `Alert: Your bill of ₱${grandTotal} is DUE TODAY (${formattedDate}). Settle today to prevent overdue surcharge.`;
          reminderType = 'REMINDER_STAGE_0_DUE_TODAY';
          break;
      }

      await db.query(`
        INSERT INTO notifications (user_id, title, message, type, related_id, related_type, status, created_at, user_type)
        VALUES ($1, $2, $3, $4, $5, $6, 'unread', NOW(), 'homeowner')
      `, [bill.homeowner_id, title, message, reminderType, bill.bill_id, 'bill']);

      sweepResults.remindersCount++;
    }

    if (io) {
      io.emit('dashboard_update');
      io.emit('notification_update');
    }

    console.log(`[SWEEP 3: REMINDERS] Dispatched reminders: ${sweepResults.remindersCount}.`);
    return sweepResults;
  } catch (err) {
    console.error('[CRON ERROR] Triple sweep failed:', err);
    return { error: err.message };
  }
}

