import cron from 'node-cron';
import db from '../config/db.js';
import { io } from '../socket.js';
import { createNotification } from '../routes/notifications.js';
import { sendSummonNoticeEmail } from '../utils/emailService.js';

/**
 * Daily Violation & Overdue Governance Cron Job
 * Runs every midnight at 00:00 (0 0 * * *).
 *
 * Tasks:
 * 1. Scans for unpaid tickets whose due_date < CURRENT_DATE and sets status to 'overdue'.
 * 2. Checks for tickets that have been OVERDUE for 30+ days without a final summon notice:
 *    - Auto-generates a 'FINAL_SUMMON' in summon_notices scheduled for 7 days ahead.
 *    - Dispatches a high-priority Nodemailer Final Warning Email to the homeowner.
 *    - Pushes a real-time WebSocket notification.
 */
export function startViolationOverdueCron() {
  cron.schedule('0 0 * * *', async () => {
    console.log('[CRON 00:00 AM] Running daily violation overdue check and final summons scan...');
    await processOverdueViolations();
  });

  console.log('[Cron] Daily violation overdue and final summons cron initialized (Midnight 00:00 AM).');
}

export async function processOverdueViolations() {
  try {
    // 1. Mark unpaid tickets past due_date as 'overdue'
    const overdueResult = await db.query(`
      UPDATE violations
      SET status = 'overdue',
          updated_at = CURRENT_TIMESTAMP
      WHERE LOWER(status) IN ('unpaid', 'pending')
        AND due_date < CURRENT_DATE
        AND deleted_at IS NULL
        -- If an active promissory note exists with a future date, don't mark as overdue yet
        AND NOT (
          resolution_type = 'promissory_note' 
          AND promissory_extended_due IS NOT NULL 
          AND promissory_extended_due >= CURRENT_DATE
        )
      RETURNING id, homeowner_id, reference_number, penalty;
    `);

    if (overdueResult.rows.length > 0) {
      console.log(`[ViolationCron] Marked ${overdueResult.rows.length} tickets as OVERDUE.`);
      // Emit websocket alert for each homeowner
      for (const row of overdueResult.rows) {
        if (io) {
          io.emit('violation_status_updated', {
            violationId: row.id,
            homeownerId: row.homeowner_id,
            status: 'overdue'
          });
        }
      }
    }

    // 2. Identify violations overdue for 30+ days with no final summon generated yet
    const finalSummonCandidates = await db.query(`
      SELECT 
        v.id AS violation_id,
        v.reference_number,
        v.penalty,
        v.due_date,
        v.violation_type,
        (CURRENT_DATE - DATE(v.due_date)) AS overdue_days,
        h.id AS homeowner_id,
        h.full_name,
        h.first_name,
        h.last_name,
        h.email,
        h.lot_number,
        h.block
      FROM violations v
      JOIN homeowners h ON v.homeowner_id = h.id
      WHERE LOWER(v.status) = 'overdue'
        AND v.deleted_at IS NULL
        AND (CURRENT_DATE - DATE(v.due_date)) >= 30
        AND COALESCE(v.final_summon_sent, FALSE) = FALSE;
    `);

    let finalSummonsCount = 0;

    for (const v of finalSummonCandidates.rows) {
      const hearingDate = new Date();
      hearingDate.setDate(hearingDate.getDate() + 7); // Schedule hearing in 7 days
      hearingDate.setHours(10, 0, 0, 0); // 10:00 AM standard

      const summonRef = `SUMMON-FNL-${v.violation_id}-${Date.now().toString().slice(-4)}`;

      // Insert into summon_notices
      await db.query(`
        INSERT INTO summon_notices (
          summon_reference,
          violation_id,
          homeowner_id,
          summon_type,
          hearing_date,
          location,
          status,
          notes,
          issued_by
        ) VALUES ($1, $2, $3, 'FINAL_SUMMON', $4, $5, 'ACTIVE', $6, 'HOA Grievance Committee')
      `, [
        summonRef,
        v.violation_id,
        v.homeowner_id,
        hearingDate,
        'HOA Administrative Office / Clubhouse Conference Hall',
        `Final summons issued due to delinquent overdue fine (30+ days) for citation ${v.reference_number || v.violation_id}.`
      ]);

      // Mark violation as final_summon_sent
      await db.query(`
        UPDATE violations
        SET final_summon_sent = TRUE,
            final_summon_date = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [v.violation_id]);

      // Create in-app system notification
      const residentName = v.full_name || `${v.first_name || ''} ${v.last_name || ''}`.trim() || 'Resident';
      await createNotification(
        v.homeowner_id,
        'FINAL_SUMMON_NOTICE',
        'FINAL SUMMON NOTICE: Delinquent Violation Fine (30+ Days)',
        `Dear ${residentName}, citation ${v.reference_number || v.violation_id} is over 30 days overdue. You are formally summoned to a hearing on ${hearingDate.toLocaleDateString('en-PH')} at 10:00 AM. Facility privileges are restricted.`,
        v.violation_id,
        'violation'
      );

      // Send automated Email via Nodemailer
      if (v.email) {
        sendSummonNoticeEmail({
          to: v.email,
          residentName,
          summonReference: summonRef,
          hearingDate,
          location: 'HOA Administrative Office / Clubhouse Conference Hall',
          reason: `Unpaid citation ${v.reference_number} is delinquent for over 30 days (₱${Number(v.penalty).toFixed(2)}).`,
          isFinal: true
        }).catch(err => console.error('[ViolationCron] Email dispatch error:', err.message));
      }

      // Real-time socket broadcast
      if (io) {
        io.emit('final_summon_issued', {
          homeownerId: v.homeowner_id,
          violationId: v.violation_id,
          summonReference: summonRef,
          hearingDate
        });
      }

      finalSummonsCount++;
    }

    if (finalSummonsCount > 0) {
      console.log(`[ViolationCron] Generated ${finalSummonsCount} FINAL SUMMON notices and alert emails.`);
    }

    return { overdueCount: overdueResult.rows.length, finalSummonsCount };
  } catch (error) {
    console.error('[ViolationCron Error]:', error);
  }
}

