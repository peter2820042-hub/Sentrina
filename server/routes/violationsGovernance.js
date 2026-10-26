import express from 'express';
import pool from '../config/db.js';
import { requireAdminOrStaff, requireHomeowner, requireAnyAuthenticated } from '../middlewares/auth.js';
import { createNotification, broadcastToAdminsAndStaff } from './notifications.js';
import { sendViolationCitationEmail, sendSummonNoticeEmail } from '../utils/emailService.js';
import { io } from '../socket.js';
import { getHomeownerByLotBlock } from '../utils/helpers.js';

const router = express.Router();

/**
 * System Audit Log helper
 */
async function recordAuditLog({ adminId, adminName, role, action, targetId, details, ipAddress }) {
  try {
    await pool.query(
      `INSERT INTO system_audit_logs (admin_id, admin_name, role, action, target_module, target_id, details, ip_address)
       VALUES ($1, $2, $3, $4, 'VIOLATIONS', $5, $6, $7)`,
      [adminId || null, adminName || 'System', role || 'admin', action, targetId || null, JSON.stringify(details || {}), ipAddress || null]
    );

    // Also populate general audit_logs table for compatibility
    await pool.query(
      `INSERT INTO audit_logs (user_name, user_role, action, module, description, ip_address, status)
       VALUES ($1, $2, $3, 'Violations', $4, $5, 'Success')`,
      [adminName || 'Admin', role || 'admin', action, `Violation #${targetId || 'N/A'}: ${action}`, ipAddress || null]
    );
  } catch (err) {
    console.error('[recordAuditLog Error]:', err.message);
  }
}

// =========================================================================
// 1. REPORTING & SECURITY
// =========================================================================

/**
 * POST /api/violations/report
 * Homeowners file anonymous/privacy-shielded violation reports.
 * RESTRICTIONS:
 * - Validation blocking users from reporting their own Block/Lot
 * - Defaults to 'pending' (Under Verification)
 * - Privacy Shield: Reporter's identity remains masked from public / violator
 */
router.post('/report', requireHomeowner, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const { violationType, description, incidentDate, block, lotNumber, image } = req.body;

  if (!block || !lotNumber) {
    return res.status(400).json({ error: 'Target block and lot number are required' });
  }

  if (!violationType) {
    return res.status(400).json({ error: 'Violation type is required' });
  }

  // Self-Reporting Restriction: Disallow reporting own unit
  const reporterBlock = (authUser.block || '').trim().toLowerCase();
  const reporterLot = (authUser.lotNumber || '').trim().toLowerCase();
  const targetBlock = String(block).trim().toLowerCase();
  const targetLot = String(lotNumber).trim().toLowerCase();

  if (reporterBlock && reporterLot && reporterBlock === targetBlock && reporterLot === targetLot) {
    return res.status(400).json({
      error: 'Self-reporting restriction: You cannot file a violation report against your own Block and Lot.'
    });
  }

  try {
    // Resolve offender name neutrally
    let offenderName = 'Resident';
    try {
      const offender = await getHomeownerByLotBlock(lotNumber, block, 'active');
      if (offender) {
        offenderName = offender.fullName || `${offender.firstName || ''} ${offender.lastName || ''}`.trim() || offender.username;
      }
    } catch (e) {
      console.warn('Could not resolve offender name:', e.message);
    }

    const incidentDateVal = incidentDate || new Date().toISOString().split('T')[0];

    // Privacy Shield: Save reporter homeowner_id for administrative traceability,
    // but this is NEVER sent to the accused resident.
    const result = await pool.query(
      `INSERT INTO violation_reports (homeowner_id, lot_number, block, resident_name, violation_type, description, incident_date, status, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8)
       RETURNING *`,
      [authUser.id || null, lotNumber, block, offenderName, violationType, description || '', incidentDateVal, image || null]
    );

    const newReport = result.rows[0];
    const refNumber = `VR - ${String(newReport.id).padStart(2, '0')}`;
    await pool.query(`UPDATE violation_reports SET reference_number = $1 WHERE id = $2`, [refNumber, newReport.id]);
    newReport.reference_number = refNumber;

    // Notify Admins & Staff
    await broadcastToAdminsAndStaff(pool, {
      type: 'new_violation_report',
      title: 'New Violation Report Filed',
      message: `A community violation report (${violationType}) was submitted for Block ${block}, Lot ${lotNumber}. (Pending Verification)`,
      relatedId: newReport.id,
      relatedType: 'violation_report',
      actorName: 'Community Homeowner (Privacy Shielded)'
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: 'Violation report submitted successfully. It is now Pending Verification by security/staff.',
      report: newReport,
      referenceNumber: refNumber
    });
  } catch (error) {
    console.error('Error submitting violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/violations/reports
 * Allows Admin and Staff to fetch citizen violation reports with filtering, pagination, and archive support.
 */
router.get('/reports', requireAdminOrStaff, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 100,
      status,
      block,
      lotNumber,
      type,
      date,
      q,
      is_archived
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10) || 100));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    // Archive check
    if (is_archived === 'true') {
      conditions.push('deleted_at IS NOT NULL');
    } else {
      conditions.push('deleted_at IS NULL');
    }

    if (status) {
      params.push(status);
      conditions.push(`LOWER(status) = LOWER($${params.length})`);
    }

    if (block) {
      params.push(block);
      conditions.push(`block = $${params.length}`);
    }

    if (lotNumber) {
      params.push(lotNumber);
      conditions.push(`lot_number = $${params.length}`);
    }

    if (type) {
      params.push(type);
      conditions.push(`LOWER(violation_type) = LOWER($${params.length})`);
    }

    if (date) {
      // Handles YYYY-MM or exact date
      params.push(`${date}%`);
      conditions.push(`(CAST(incident_date AS TEXT) LIKE $${params.length} OR TO_CHAR(created_at, 'YYYY-MM') LIKE $${params.length})`);
    }

    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      conditions.push(`(
        resident_name ILIKE $${params.length} OR
        reference_number ILIKE $${params.length} OR
        violation_type ILIKE $${params.length} OR
        description ILIKE $${params.length} OR
        block ILIKE $${params.length} OR
        lot_number ILIKE $${params.length}
      )`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Total count query
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM violation_reports ${whereClause}`,
      params
    );
    const total = countResult.rows[0]?.total || 0;
    const totalPages = Math.ceil(total / limitNum) || 1;

    // Fetch reports
    const dataParams = [...params, limitNum, offset];
    const dataResult = await pool.query(
      `SELECT id, reference_number, homeowner_id, lot_number, block, resident_name,
              violation_type, description, incident_date, status, review_notes,
              reviewed_by, reviewed_at, created_at, updated_at, deleted_at, image
       FROM violation_reports
       ${whereClause}
       ORDER BY id DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    res.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages
      }
    });
  } catch (error) {
    console.error('Error fetching admin violation reports:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/violations/my-reports
 * Allows the logged-in homeowner to track all violation reports they filed
 * with real-time status: 'pending' (Under Verification), 'approved', or 'rejected'.
 */
router.get('/my-reports', requireHomeowner, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  try {
    const result = await pool.query(
      `SELECT id, reference_number, violation_type, description, incident_date,
              block, lot_number, resident_name, status, review_notes, reviewed_at,
              created_at, image
       FROM violation_reports
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id DESC`,
      [authUser.id]
    );

    res.json({
      success: true,
      reports: result.rows
    });
  } catch (error) {
    console.error('Error fetching homeowner reports:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================================
// 2 & 3. VERIFICATION, DYNAMIC PENALTY MATRIX & SUMMON NOTICES
// =========================================================================

/**
 * POST /api/violations/reports/:id/approve
 * Approves a report with Dynamic Penalty Matrix & Summon generation:
 * - Table violation_types categorizing offenses as 'Minor' or 'Major'.
 * - Minor: 1st (₱0 Warning) -> 2nd (₱500) -> 3rd+ (₱1000 + auto-generate summon_notices record for hearing in 7 days).
 * - Major: 1st+ (Instant ₱5000 + auto-generate Summon Notice for hearing in 7 days).
 * - Sends automated Nodemailer email & WebSocket alert.
 * - Sets 3-Day Appeal Window.
 * - Logs to system_audit_logs.
 */
router.post('/reports/:id/approve', requireAdminOrStaff, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const adminId = authUser.id;
  const adminName = authUser.username || authUser.fullName || 'Admin';
  const reportId = req.params.id;
  const reviewNotes = (req.body.reviewNotes || '').trim();

  try {
    const reportResult = await pool.query('SELECT * FROM violation_reports WHERE id = $1', [reportId]);
    if (reportResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation report not found' });
    }

    const report = reportResult.rows[0];
    if (report.status !== 'pending') {
      return res.status(400).json({ error: `Report has already been marked as ${report.status}` });
    }

    // Resolve Offender
    const offender = await getHomeownerByLotBlock(report.lot_number, report.block, 'active');
    if (!offender) {
      return res.status(404).json({ error: 'Offender homeowner not found for this block and lot' });
    }

    // Determine category from violation_types table
    const vtResult = await pool.query(
      `SELECT category, default_fine FROM violation_types WHERE LOWER(name) = LOWER($1) LIMIT 1`,
      [report.violation_type]
    );

    let category = 'Minor';
    let baseFine = 0;
    if (vtResult.rows.length > 0) {
      category = vtResult.rows[0].category || 'Minor';
      baseFine = parseFloat(vtResult.rows[0].default_fine) || 0;
    }

    // Count historical offenses for this homeowner and violation_type
    const historyResult = await pool.query(
      `SELECT COUNT(*) as count FROM violations 
       WHERE homeowner_id = $1 
         AND LOWER(violation_type) = LOWER($2) 
         AND deleted_at IS NULL`,
      [offender.id, report.violation_type]
    );
    const priorCount = parseInt(historyResult.rows[0].count, 10) || 0;
    const currentOffenseCount = (req.body.offenseCount !== undefined && req.body.offenseCount !== null && parseInt(req.body.offenseCount, 10) > 0) ? parseInt(req.body.offenseCount, 10) : (priorCount + 1);

    // DYNAMIC PENALTY MATRIX LOGIC
    let penalty = 0;
    let autoSummonNeeded = false;
    let summonType = 'HEARING';

    if (category === 'Major') {
      penalty = 5000.00;
      autoSummonNeeded = true;
      summonType = 'MAJOR_OFFENSE';
    } else {
      // Minor offense tier
      if (currentOffenseCount === 1) {
        penalty = 0.00; // 1st: ₱0 Warning
      } else if (currentOffenseCount === 2) {
        penalty = 500.00; // 2nd: ₱500
      } else {
        penalty = 1000.00; // 3rd+: ₱1000 + auto-summon hearing
        autoSummonNeeded = true;
        summonType = 'HEARING';
      }
    }

    // Manual override if admin explicitly entered penalty
    if (req.body.penalty !== undefined && req.body.penalty !== null && req.body.penalty !== '') {
      const parsedPenalty = parseFloat(req.body.penalty);
      if (!isNaN(parsedPenalty)) {
        penalty = parsedPenalty;
      }
    }

    const dateIssued = report.incident_date || new Date().toISOString().split('T')[0];
    const dueDate = new Date(new Date(dateIssued).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    // 3-Day Appeal Window
    const appealDeadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

    const initialViolationStatus = penalty === 0 ? 'warning' : 'unpaid';

    // Insert approved violation
    const violationResult = await pool.query(
      `INSERT INTO violations (
        homeowner_id, violation_type, description, date_issued, due_date, 
        status, penalty, image, category, offense_count, appeal_deadline
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        offender.id,
        report.violation_type,
        report.description || '',
        dateIssued,
        dueDate,
        initialViolationStatus,
        penalty,
        report.image || null,
        category,
        currentOffenseCount,
        appealDeadline
      ]
    );

    const newViolation = violationResult.rows[0];
    const violationRef = `V - ${String(newViolation.id).padStart(2, '0')}`;
    await pool.query(`UPDATE violations SET reference_number = $1 WHERE id = $2`, [violationRef, newViolation.id]);
    newViolation.reference_number = violationRef;

    // Update the report to approved
    await pool.query(
      `UPDATE violation_reports 
       SET status = 'approved', review_notes = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [reviewNotes, adminName, reportId]
    );

    let createdSummon = null;

    // AUTO-GENERATE SUMMON NOTICE IF REQUIRED (Hearing in 7 days)
    if (autoSummonNeeded) {
      const hearingDate = new Date();
      hearingDate.setDate(hearingDate.getDate() + 7);
      hearingDate.setHours(14, 0, 0, 0); // 2:00 PM standard hearing

      const summonRef = `SUMMON-${category === 'Major' ? 'MJR' : 'HRG'}-${newViolation.id}-${Date.now().toString().slice(-4)}`;

      const summonRes = await pool.query(
        `INSERT INTO summon_notices (
          summon_reference, violation_id, homeowner_id, summon_type, hearing_date, location, status, notes, issued_by
        ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, $8)
        RETURNING *`,
        [
          summonRef,
          newViolation.id,
          offender.id,
          summonType,
          hearingDate,
          'HOA Administrative Office / Clubhouse Conference Hall',
          `Hearing scheduled for ${category} offense (${currentOffenseCount}${currentOffenseCount === 1 ? 'st' : currentOffenseCount === 2 ? 'nd' : 'rd+'} occurrence) under citation ${violationRef}.`,
          'HOA Grievance Committee'
        ]
      );
      createdSummon = summonRes.rows[0];

      // Send Summon Email
      if (offender.email) {
        sendSummonNoticeEmail({
          to: offender.email,
          residentName: offender.fullName || offender.username,
          summonReference: summonRef,
          hearingDate,
          location: 'HOA Administrative Office / Clubhouse Conference Hall',
          reason: `${category} Offense (${report.violation_type}) - Citation ${violationRef}`,
          isFinal: false
        }).catch(err => console.error('Summon email error:', err.message));
      }
    }

    // Send Citation Email with 3-Day Appeal Notice
    if (offender.email) {
      sendViolationCitationEmail({
        to: offender.email,
        residentName: offender.fullName || offender.username,
        referenceNumber: violationRef,
        violationType: report.violation_type,
        category,
        offenseCount: currentOffenseCount,
        penalty,
        dueDate,
        appealDeadline,
        description: report.description
      }).catch(err => console.error('Citation email error:', err.message));
    }

    // In-app Notifications
    await createNotification(pool, {
      userId: offender.id,
      type: 'violation',
      title: `Notice of Violation: ${report.violation_type}`,
      message: `An official citation (${violationRef}) has been issued. Tier: ${category} (${currentOffenseCount}x). Fine: ₱${Number(penalty).toFixed(2)}. 3-Day appeal window active.`,
      relatedId: newViolation.id,
      relatedType: 'violation'
    });

    // Notify Reporter (Privacy Shielded: does not expose reporter to offender)
    if (report.homeowner_id) {
      await createNotification(pool, {
        userId: report.homeowner_id,
        type: 'violation',
        title: `Report Verified & Citation Issued`,
        message: `Your community report regarding ${report.violation_type} has been verified and processed by HOA staff. Thank you for helping keep Sentrina safe.`,
        relatedId: newViolation.id,
        relatedType: 'violation'
      });
    }

    // AUDIT TRAIL LOGGING
    await recordAuditLog({
      adminId,
      adminName,
      role: authUser.role,
      action: 'APPROVE_VIOLATION_REPORT',
      targetId: newViolation.id,
      details: {
        reportId: report.id,
        violationRef,
        category,
        offenseCount: currentOffenseCount,
        penalty,
        autoSummonIssued: autoSummonNeeded,
        summonReference: createdSummon?.summon_reference || null,
        reviewNotes
      },
      ipAddress: req.ip
    });

    if (io) {
      io.emit('dashboard_update');
      io.emit('violation_approved', {
        violationId: newViolation.id,
        homeownerId: offender.id,
        referenceNumber: violationRef
      });
    }

    res.json({
      success: true,
      message: 'Violation report approved, penalty calculated, and citation notice dispatched.',
      violation: newViolation,
      summon: createdSummon,
      referenceNumber: violationRef
    });
  } catch (error) {
    console.error('Error approving report:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/violations/reports/:id/reject
 * Rejects a report with mandatory review reason and logs audit trail.
 */
router.post('/reports/:id/reject', requireAdminOrStaff, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const adminId = authUser.id;
  const adminName = authUser.username || authUser.fullName || 'Admin';
  const reportId = req.params.id;
  const reviewNotes = (req.body.reviewNotes || '').trim();

  if (!reviewNotes) {
    return res.status(400).json({ error: 'Review reason/notes are required when rejecting a report.' });
  }

  try {
    const reportResult = await pool.query('SELECT * FROM violation_reports WHERE id = $1', [reportId]);
    if (reportResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation report not found' });
    }

    const report = reportResult.rows[0];
    if (report.status !== 'pending') {
      return res.status(400).json({ error: `Report has already been marked as ${report.status}` });
    }

    await pool.query(
      `UPDATE violation_reports 
       SET status = 'rejected', review_notes = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [reviewNotes, adminName, reportId]
    );

    // Notify Reporter
    if (report.homeowner_id) {
      await createNotification(pool, {
        userId: report.homeowner_id,
        type: 'violation_report',
        title: `Violation Report Unverified / Dismissed`,
        message: `Your report (${report.reference_number || 'VR-' + report.id}) was reviewed by HOA staff. Reason: ${reviewNotes}`,
        relatedId: report.id,
        relatedType: 'violation_report'
      });
    }

    // AUDIT TRAIL LOGGING
    await recordAuditLog({
      adminId,
      adminName,
      role: authUser.role,
      action: 'REJECT_VIOLATION_REPORT',
      targetId: report.id,
      details: {
        reportId: report.id,
        violationType: report.violation_type,
        block: report.block,
        lotNumber: report.lot_number,
        reviewNotes
      },
      ipAddress: req.ip
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: 'Violation report rejected and audit logged.',
      report
    });
  } catch (error) {
    console.error('Error rejecting violation report:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================================
// 4. APPEAL MECHANISM (3-Day Window)
// =========================================================================

/**
 * POST /api/violations/:id/appeal
 * Homeowner submits an appeal within the 3-day window.
 * Changes status to 'under_appeal'.
 */
router.post('/:id/appeal', requireHomeowner, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const violationId = req.params.id;
  const { reason } = req.body;

  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'Appeal justification reason is required.' });
  }

  try {
    const vResult = await pool.query(
      `SELECT v.*, h.lot_number 
       FROM violations v 
       JOIN homeowners h ON v.homeowner_id = h.id 
       WHERE v.id = $1 AND v.deleted_at IS NULL`,
      [violationId]
    );

    if (vResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation ticket not found' });
    }

    const violation = vResult.rows[0];

    // Authorize homeowner owns this ticket
    if (violation.homeowner_id !== authUser.id && violation.lot_number !== authUser.lotNumber) {
      return res.status(403).json({ error: 'Unauthorized: You can only file an appeal for your own citation.' });
    }

    // Check 3-day appeal window
    if (violation.appeal_deadline && new Date() > new Date(violation.appeal_deadline)) {
      return res.status(400).json({
        error: 'Appeal window expired. Appeals must be filed within 3 days of citation issuance.'
      });
    }

    if (violation.appeal_status === 'pending') {
      return res.status(400).json({ error: 'An appeal is already under review for this ticket.' });
    }

    // Update violation to under_appeal
    await pool.query(
      `UPDATE violations 
       SET status = 'under_appeal',
           appeal_status = 'pending',
           appeal_reason = $1,
           appeal_filed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [reason.trim(), violationId]
    );

    // Broadcast to Admins and Staff
    await broadcastToAdminsAndStaff(pool, {
      type: 'violation_appeal_filed',
      title: 'Violation Appeal Filed',
      message: `Homeowner for citation ${violation.reference_number || violationId} filed an appeal: "${reason.trim().slice(0, 60)}..."`,
      relatedId: violation.id,
      relatedType: 'violation',
      actorName: authUser.fullName || authUser.username
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: 'Your appeal has been submitted and is currently under Administrative Review.',
      status: 'under_appeal'
    });
  } catch (error) {
    console.error('Error filing appeal:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/violations/:id/review-appeal
 * Admin grants or denies the appeal.
 */
router.post('/:id/review-appeal', requireAdminOrStaff, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const violationId = req.params.id;
  const { decision, notes, newPenalty } = req.body; // decision: 'grant' | 'deny'

  if (!['grant', 'deny'].includes(decision)) {
    return res.status(400).json({ error: "Decision must be 'grant' or 'deny'." });
  }

  try {
    const vResult = await pool.query('SELECT * FROM violations WHERE id = $1 AND deleted_at IS NULL', [violationId]);
    if (vResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    const violation = vResult.rows[0];
    const isGranted = decision === 'grant';
    const updatedStatus = isGranted ? 'resolved' : (Number(violation.penalty) > 0 ? 'unpaid' : 'warning');
    const adjustedPenalty = isGranted ? 0.00 : (newPenalty !== undefined ? parseFloat(newPenalty) : violation.penalty);

    await pool.query(
      `UPDATE violations 
       SET status = $1,
           penalty = $2,
           appeal_status = $3,
           appeal_reviewed_at = CURRENT_TIMESTAMP,
           appeal_reviewed_by = $4,
           appeal_review_notes = $5,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        updatedStatus,
        adjustedPenalty,
        isGranted ? 'granted' : 'denied',
        authUser.username || 'Admin',
        notes || '',
        violationId
      ]
    );

    // Notify resident
    await createNotification(pool, {
      userId: violation.homeowner_id,
      type: 'violation',
      title: `Appeal Decision: ${isGranted ? 'Appeal Granted' : 'Appeal Denied'}`,
      message: `Your appeal for citation ${violation.reference_number || violationId} was ${isGranted ? 'granted (₱0 fine)' : 'denied'}. Remarks: ${notes || 'Reviewed by Admin'}.`,
      relatedId: violation.id,
      relatedType: 'violation'
    });

    // Audit log
    await recordAuditLog({
      adminId: authUser.id,
      adminName: authUser.username,
      role: authUser.role,
      action: isGranted ? 'GRANT_VIOLATION_APPEAL' : 'DENY_VIOLATION_APPEAL',
      targetId: violation.id,
      details: { decision, notes, adjustedPenalty },
      ipAddress: req.ip
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: `Appeal ${decision}ed successfully.`,
      status: updatedStatus,
      penalty: adjustedPenalty
    });
  } catch (error) {
    console.error('Error reviewing appeal:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================================
// 6. SETTLEMENT & PENALTY CONVERSION (Strictly OTC)
// =========================================================================

/**
 * POST /api/violations/:id/pay-otc
 * Process Cash Payment Over-The-Counter -> status PAID
 */
router.post('/:id/pay-otc', requireAdminOrStaff, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const violationId = req.params.id;
  const { cashTendered, receiptNumber, remarks } = req.body;

  try {
    const vResult = await pool.query(
      `SELECT v.*, h.full_name, h.email, h.lot_number, h.block 
       FROM violations v 
       JOIN homeowners h ON v.homeowner_id = h.id 
       WHERE v.id = $1 AND v.deleted_at IS NULL`,
      [violationId]
    );

    if (vResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation ticket not found' });
    }

    const violation = vResult.rows[0];
    const penaltyAmount = parseFloat(violation.penalty) || 0;
    const tendered = parseFloat(cashTendered) || penaltyAmount;
    const change = Math.max(0, tendered - penaltyAmount);

    // 1. Create payment entry
    const paymentRes = await pool.query(
      `INSERT INTO payments (
        homeowner_id, amount, payment_date, payment_method, status, 
        approved_date, cash_tendered, change_amount, payment_type
      ) VALUES ($1, $2, CURRENT_TIMESTAMP, 'Cash', 'paid', CURRENT_TIMESTAMP, $3, $4, 'violation_settlement')
      RETURNING *`,
      [violation.homeowner_id, penaltyAmount, tendered, change]
    );

    const payment = paymentRes.rows[0];

    // 2. Link payment_items
    await pool.query(
      `INSERT INTO payment_items (payment_id, item_type, item_id, amount_applied)
       VALUES ($1, 'violation', $2, $3)`,
      [payment.id, violation.id, penaltyAmount]
    );

    // 3. Mark violation as PAID
    await pool.query(
      `UPDATE violations 
       SET status = 'paid',
           resolution_type = 'pay_otc',
           resolution_notes = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [remarks || `Cash OTC Paid. Receipt: ${receiptNumber || 'N/A'}`, violationId]
    );

    // 4. Close any active summons linked to this ticket
    await pool.query(
      `UPDATE summon_notices 
       SET status = 'RESOLVED', updated_at = CURRENT_TIMESTAMP 
       WHERE violation_id = $1 AND status = 'ACTIVE'`,
      [violationId]
    );

    // In-app notification
    await createNotification(pool, {
      userId: violation.homeowner_id,
      type: 'violation',
      title: `Violation Paid: ${violation.reference_number || 'Ref#' + violation.id}`,
      message: `Your cash payment of ₱${penaltyAmount.toFixed(2)} was received and verified. Citation status is now PAID.`,
      relatedId: violation.id,
      relatedType: 'violation'
    });

    // Audit log
    await recordAuditLog({
      adminId: authUser.id,
      adminName: authUser.username,
      role: authUser.role,
      action: 'PAY_VIOLATION_OTC',
      targetId: violation.id,
      details: {
        paymentId: payment.id,
        amount: penaltyAmount,
        cashTendered: tendered,
        change,
        receiptNumber
      },
      ipAddress: req.ip
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: `Cash payment of ₱${penaltyAmount.toFixed(2)} recorded successfully. Ticket marked as PAID.`,
      paymentId: payment.id,
      status: 'paid'
    });
  } catch (error) {
    console.error('Error processing OTC payment:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/violations/:id/convert-community-service
 * Converts monetary penalty to Community Service hours.
 * Changes status to 'for_community_service'.
 */
router.post('/:id/convert-community-service', requireAdminOrStaff, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const violationId = req.params.id;
  const { serviceHours, notes } = req.body;

  const hours = parseInt(serviceHours, 10) || 8; // Default 8 hours community service

  try {
    const vResult = await pool.query('SELECT * FROM violations WHERE id = $1 AND deleted_at IS NULL', [violationId]);
    if (vResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    const violation = vResult.rows[0];

    await pool.query(
      `UPDATE violations 
       SET status = 'for_community_service',
           resolution_type = 'community_service',
           community_service_hours = $1,
           community_service_completed = FALSE,
           resolution_notes = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [hours, notes || `Penalty converted to ${hours} hours of community service`, violationId]
    );

    // Notify homeowner
    await createNotification(pool, {
      userId: violation.homeowner_id,
      type: 'violation',
      title: 'Penalty Converted to Community Service',
      message: `Your violation fine (${violation.reference_number}) was converted to ${hours} hours of Subdivision Community Service. Please coordinate with Administration.`,
      relatedId: violation.id,
      relatedType: 'violation'
    });

    // Audit log
    await recordAuditLog({
      adminId: authUser.id,
      adminName: authUser.username,
      role: authUser.role,
      action: 'CONVERT_COMMUNITY_SERVICE',
      targetId: violation.id,
      details: { hours, notes },
      ipAddress: req.ip
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: `Ticket converted to ${hours} hours of Community Service.`,
      status: 'for_community_service',
      serviceHours: hours
    });
  } catch (error) {
    console.error('Error converting to community service:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/violations/:id/promissory-note
 * Extends the due date and temporarily lifts feature locks.
 */
router.post('/:id/promissory-note', requireAdminOrStaff, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  const violationId = req.params.id;
  const { extendedDate, reason } = req.body;

  if (!extendedDate) {
    return res.status(400).json({ error: 'Extended due date is required for a promissory note.' });
  }

  try {
    const vResult = await pool.query('SELECT * FROM violations WHERE id = $1 AND deleted_at IS NULL', [violationId]);
    if (vResult.rows.length === 0) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    const violation = vResult.rows[0];

    await pool.query(
      `UPDATE violations 
       SET status = 'promissory_pending',
           resolution_type = 'promissory_note',
           promissory_extended_due = $1,
           promissory_note_reason = $2,
           due_date = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [extendedDate, reason || 'Promissory extension approved', violationId]
    );

    // Notify homeowner
    await createNotification(pool, {
      userId: violation.homeowner_id,
      type: 'violation',
      title: 'Promissory Note Approved',
      message: `Your payment extension request for citation ${violation.reference_number} is approved until ${extendedDate}. Facility restrictions temporarily lifted.`,
      relatedId: violation.id,
      relatedType: 'violation'
    });

    // Audit log
    await recordAuditLog({
      adminId: authUser.id,
      adminName: authUser.username,
      role: authUser.role,
      action: 'APPROVE_PROMISSORY_NOTE',
      targetId: violation.id,
      details: { extendedDate, reason },
      ipAddress: req.ip
    });

    if (io) io.emit('dashboard_update');

    res.json({
      success: true,
      message: `Promissory note applied. Due date extended to ${extendedDate}. Sanctions temporarily lifted.`,
      status: 'promissory_pending',
      extendedDate
    });
  } catch (error) {
    console.error('Error creating promissory note:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================================
// 8. VIOLATION ANALYTICS DASHBOARD (Business Intelligence)
// =========================================================================

/**
 * GET /api/violations/analytics
 * Provides aggregated business intelligence for Recharts visualizations:
 * 1. Top Violations (Count by violation type)
 * 2. Hotspot Blocks (Count by Block/Lot)
 * 3. Collection Rate (Paid vs Unpaid vs Warning ratio & monetary collection)
 */
router.get('/analytics', requireAdminOrStaff, async (req, res) => {
  try {
    // 1. Top Violations by frequency
    const topViolationsResult = await pool.query(`
      SELECT 
        COALESCE(violation_type, 'Unspecified') AS name,
        COUNT(*)::int AS count,
        COALESCE(SUM(penalty), 0)::float AS total_fines
      FROM violations
      WHERE deleted_at IS NULL
      GROUP BY violation_type
      ORDER BY count DESC
      LIMIT 8
    `);

    // 2. Hotspot Blocks
    const hotspotsResult = await pool.query(`
      SELECT 
        CONCAT('Block ', h.block) AS block_name,
        h.block,
        COUNT(v.id)::int AS count
      FROM violations v
      JOIN homeowners h ON v.homeowner_id = h.id
      WHERE v.deleted_at IS NULL
      GROUP BY h.block
      ORDER BY count DESC
      LIMIT 8
    `);

    // 3. Collection Rate & Status Distribution
    const statusResult = await pool.query(`
      SELECT 
        CASE 
          WHEN LOWER(status) = 'paid' THEN 'Paid'
          WHEN LOWER(status) = 'warning' THEN 'Warning (₱0)'
          WHEN LOWER(status) = 'overdue' THEN 'Overdue'
          WHEN LOWER(status) IN ('unpaid', 'pending') THEN 'Unpaid'
          WHEN LOWER(status) = 'under_appeal' THEN 'Under Appeal'
          WHEN LOWER(status) = 'for_community_service' THEN 'Community Service'
          ELSE 'Other'
        END AS status_group,
        COUNT(*)::int AS count,
        COALESCE(SUM(penalty), 0)::float AS amount
      FROM violations
      WHERE deleted_at IS NULL
      GROUP BY status_group
      ORDER BY count DESC
    `);

    // 4. Overall Collection Summary
    const totalsResult = await pool.query(`
      SELECT 
        COUNT(*)::int AS total_violations,
        COALESCE(SUM(CASE WHEN LOWER(status) = 'paid' THEN penalty ELSE 0 END), 0)::float AS total_collected,
        COALESCE(SUM(CASE WHEN LOWER(status) IN ('unpaid', 'pending', 'overdue') THEN penalty ELSE 0 END), 0)::float AS total_outstanding,
        COALESCE(SUM(penalty), 0)::float AS total_penalties
      FROM violations
      WHERE deleted_at IS NULL
    `);

    const totals = totalsResult.rows[0];
    const collectionPercentage = totals.total_penalties > 0 
      ? Math.round((totals.total_collected / totals.total_penalties) * 100) 
      : 100;

    // 5. Active Summons count
    const summonsCountRes = await pool.query(`
      SELECT COUNT(*)::int AS count FROM summon_notices WHERE status = 'ACTIVE'
    `);

    res.json({
      success: true,
      topViolations: topViolationsResult.rows,
      hotspotBlocks: hotspotsResult.rows,
      statusDistribution: statusResult.rows,
      summary: {
        totalViolations: totals.total_violations,
        totalCollected: totals.total_collected,
        totalOutstanding: totals.total_outstanding,
        collectionPercentage,
        activeSummons: summonsCountRes.rows[0]?.count || 0
      }
    });
  } catch (error) {
    console.error('Error fetching violation analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================================
// 9. SUMMON NOTICES ENDPOINT (Admin & Resident lookup)
// =========================================================================

/**
 * GET /api/violations/summons
 * List summon notices (with filters for homeowner or status)
 */
router.get('/summons', requireAnyAuthenticated, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  try {
    let query = `
      SELECT sn.*, h.full_name, h.lot_number, h.block, h.email, h.phone,
             v.reference_number AS violation_reference, v.violation_type, v.penalty
      FROM summon_notices sn
      JOIN homeowners h ON sn.homeowner_id = h.id
      JOIN violations v ON sn.violation_id = v.id
    `;
    const params = [];

    if (authUser.role === 'homeowner') {
      query += ` WHERE sn.homeowner_id = $1`;
      params.push(authUser.id);
    } else if (req.query.status) {
      query += ` WHERE sn.status = $1`;
      params.push(req.query.status);
    }

    query += ` ORDER BY sn.hearing_date ASC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching summons:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

