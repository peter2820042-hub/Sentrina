import { createNotification, broadcastToAdminsAndStaff } from './routes/notifications.js';
import { getHomeownerByLotBlock } from './utils/helpers.js';

export const runOverdueMarking = async (db) => {
  const [billsRes, violRes] = await Promise.all([
    db.query(
      `UPDATE bills
         SET status = 'overdue', updated_at = CURRENT_TIMESTAMP
       WHERE status IN ('pending', 'unpaid')
         AND due_date IS NOT NULL
         AND due_date < CURRENT_DATE
       RETURNING id, homeowner_id, bill_type, amount, due_date, bill_reference`
    ),
    db.query(
      `UPDATE violations
         SET status = 'overdue', updated_at = CURRENT_TIMESTAMP
       WHERE status IN ('pending', 'pending_warning', 'unpaid')
         AND due_date IS NOT NULL
         AND due_date < CURRENT_DATE
         AND deleted_at IS NULL
       RETURNING id, homeowner_id, violation_type, penalty, due_date, reference_number`
    )
  ]);

  const billsUpdated = billsRes.rows;
  const violUpdated = violRes.rows;

  for (const bill of billsUpdated) {
    try {
      const resident = await getHomeownerByLotBlock(null, null, 'active', bill.homeowner_id);
      if (resident) {
        await createNotification(db, {
          userId: resident.id,
          type: 'bill',
          title: 'Bill Overdue',
          message: `Your bill ${bill.bill_reference || `B - ${bill.id.toString().padStart(2, '0')}`} for ${bill.bill_type} (₱${bill.amount}) was due on ${bill.due_date} and is now overdue.`,
          relatedId: bill.id,
          relatedType: 'bill'
        });
      }
    } catch (notifErr) {
      console.error('Overdue bill notification error:', notifErr.message);
    }
  }

  for (const violation of violUpdated) {
    try {
      const resident = await getHomeownerByLotBlock(null, null, 'active', violation.homeowner_id);
      if (resident) {
        await createNotification(db, {
          userId: resident.id,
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

  if (billsUpdated.length > 0 || violUpdated.length > 0) {
    try {
      await broadcastToAdminsAndStaff(db, {
        type: 'overdue_run',
        title: 'Overdue Automation Run',
        message: `${billsUpdated.length} bill(s) and ${violUpdated.length} violation(s) have been marked as overdue. (by System)`,
        relatedId: null,
        relatedType: 'overdue_run'
      });
    } catch (notifError) {
      console.error('Failed to create overdue run admin/staff notification:', notifError.message);
    }
  }

  return {
    billsUpdated: billsRes.rowCount || 0,
    violationsUpdated: violRes.rowCount || 0,
    total: (billsRes.rowCount || 0) + (violRes.rowCount || 0)
  }
};

export const runPendingToUnpaidMarking = async (db) => {
  const [violResult, billResult] = await Promise.all([
    db.query(
      `UPDATE violations
         SET status = 'unpaid', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'pending'
         AND COALESCE(penalty, 0) > 0
         AND created_at <= NOW() - INTERVAL '30 seconds'
         AND deleted_at IS NULL
       RETURNING id, homeowner_id, violation_type, penalty, reference_number`
    ),
    db.query(
      `UPDATE bills
         SET status = 'unpaid', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'pending'
         AND created_at <= NOW() - INTERVAL '30 seconds'
         AND deleted_at IS NULL
       RETURNING id, homeowner_id, bill_type, amount, due_date, bill_reference`
    )
  ]);

  const violUpdated = violResult.rows;
  const billsUpdated = billResult.rows;

  for (const violation of violUpdated) {
    try {
      const resident = await getHomeownerByLotBlock(null, null, 'active', violation.homeowner_id);
      if (resident) {
        await createNotification(db, {
          userId: resident.id,
          type: 'violation',
          title: 'Violation Now Unpaid',
          message: `Your violation ${violation.reference_number || `V - ${violation.id.toString().padStart(2, '0')}`} for ${violation.violation_type} (₱${violation.penalty}) is now unpaid.`,
          relatedId: violation.id,
          relatedType: 'violation'
        });
      }
    } catch (notifErr) {
      console.error('Pending to unpaid notification error:', notifErr.message);
    }
  }

  for (const bill of billsUpdated) {
    try {
      const resident = await getHomeownerByLotBlock(null, null, 'active', bill.homeowner_id);
      if (resident) {
        await createNotification(db, {
          userId: resident.id,
          type: 'bill',
          title: 'Bill Now Unpaid',
          message: `Your bill ${bill.bill_reference || `B - ${bill.id.toString().padStart(2, '0')}`} for ${bill.bill_type} (₱${bill.amount}) is now unpaid.`,
          relatedId: bill.id,
          relatedType: 'bill'
        });
      }
    } catch (notifErr) {
      console.error('Pending to unpaid bill notification error:', notifErr.message);
    }
  }

  if (violUpdated.length > 0 || billsUpdated.length > 0) {
    try {
      await broadcastToAdminsAndStaff(db, {
        type: 'pending_to_unpaid',
        title: 'Records Marked Unpaid',
        message: `${violUpdated.length} violation(s) and ${billsUpdated.length} bill(s) have been automatically marked as unpaid. (by System)`,
        relatedId: null,
        relatedType: 'violation',
        actorName: 'System'
      });
    } catch (notifError) {
      console.error('Failed to create pending to unpaid broadcast:', notifError.message);
    }
  }

  return {
    violationsUpdated: violResult.rowCount || 0,
    billsUpdated: billResult.rowCount || 0
  };
};