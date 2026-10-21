import db from '../config/db.js';

/**
 * checkSanctions Middleware
 * Blocks access to amenities, clubhouse bookings, clearance requests,
 * or vehicle sticker issuance if the homeowner has an OVERDUE violation ticket
 * or an ACTIVE Summon Notice.
 *
 * Promissory notes with approved unexpired extensions temporarily lift this restriction.
 */
export const checkSanctions = async (req, res, next) => {
  try {
    const authUser = req.jwtUser || req.authUser;
    if (!authUser) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Admins and staff are exempt from sanctions
    if (authUser.role === 'admin' || authUser.role === 'staff') {
      return next();
    }

    const lotNumber = authUser.lotNumber || req.query.lotNumber || req.body.lotNumber;
    if (!lotNumber) {
      return next();
    }

    // 1. Fetch homeowner ID
    const homeOwnerResult = await db.query(
      `SELECT id, full_name, status FROM homeowners WHERE lot_number = $1 LIMIT 1`,
      [lotNumber]
    );

    if (homeOwnerResult.rows.length === 0) {
      return next();
    }

    const homeownerId = homeOwnerResult.rows[0].id;

    // 2. Check for active summon notices
    const summonCheck = await db.query(
      `SELECT sn.id, sn.summon_reference, sn.hearing_date, sn.summon_type
       FROM summon_notices sn
       WHERE sn.homeowner_id = $1 
         AND sn.status = 'ACTIVE'
       LIMIT 1`,
      [homeownerId]
    );

    if (summonCheck.rows.length > 0) {
      const activeSummon = summonCheck.rows[0];
      return res.status(403).json({
        error: 'Access Restricted: Active Summon Notice',
        code: 'SANCTION_ACTIVE_SUMMON',
        message: `Your account is temporarily locked from booking amenities and clearance requests due to an active Hearing Summon (${activeSummon.summon_reference}). Please settle with the HOA Administration.`,
        summon: activeSummon
      });
    }

    // 3. Check for overdue violations that are NOT protected by an unexpired promissory note
    const overdueCheck = await db.query(
      `SELECT v.id, v.reference_number, v.violation_type, v.penalty, v.due_date,
              v.promissory_extended_due
       FROM violations v
       WHERE v.homeowner_id = $1
         AND v.deleted_at IS NULL
         AND (
           LOWER(v.status) = 'overdue'
           OR (LOWER(v.status) IN ('unpaid', 'pending') AND v.due_date < CURRENT_DATE)
         )
         -- Promissory notes lift restrictions if extension is still valid
         AND NOT (
           v.resolution_type = 'promissory_note'
           AND v.promissory_extended_due IS NOT NULL
           AND v.promissory_extended_due >= CURRENT_DATE
         )
       LIMIT 1`,
      [homeownerId]
    );

    if (overdueCheck.rows.length > 0) {
      const overdueTicket = overdueCheck.rows[0];
      return res.status(403).json({
        error: 'Access Restricted: Overdue Violation Fines',
        code: 'SANCTION_OVERDUE_VIOLATION',
        message: `Amenity reservations and clearance issuance are restricted due to overdue citation (${overdueTicket.reference_number || 'Violation #' + overdueTicket.id}). Please pay via Over-The-Counter (OTC) or submit an approved promissory note.`,
        ticket: overdueTicket
      });
    }

    // No sanctions found, proceed
    next();
  } catch (error) {
    console.error('[checkSanctions Middleware Error]:', error);
    next(error);
  }
};

export default checkSanctions;

