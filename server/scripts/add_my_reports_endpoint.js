import fs from 'fs';

const filePath = 'server/routes/violationsGovernance.js';
let content = fs.readFileSync(filePath, 'utf8');

const target = `    res.json({
      success: true,
      message: 'Violation report submitted successfully. It is now Pending Verification by security/staff.',
      report: newReport,
      referenceNumber: refNumber
    });
  } catch (error) {
    console.error('Error submitting violation report:', error);
    res.status(500).json({ error: error.message });
  }
});`;

const replacement = `    res.json({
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
 * GET /api/violations/my-reports
 * Allows the logged-in homeowner to track all violation reports they filed
 * with real-time status: 'pending' (Under Verification), 'approved', or 'rejected'.
 */
router.get('/my-reports', requireHomeowner, async (req, res) => {
  const authUser = req.jwtUser || req.authUser;
  try {
    const result = await pool.query(
      \`SELECT id, reference_number, violation_type, description, incident_date,
              block, lot_number, resident_name, status, review_notes, reviewed_at,
              created_at, image
       FROM violation_reports
       WHERE homeowner_id = $1 AND deleted_at IS NULL
       ORDER BY id DESC\`,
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
});`;

let normalizedContent = content.replace(/\r\n/g, '\n');
let normalizedTarget = target.replace(/\r\n/g, '\n');

if (normalizedContent.includes(normalizedTarget)) {
  const isCRLF = content.includes('\r\n');
  const updated = normalizedContent.replace(normalizedTarget, replacement.replace(/\r\n/g, '\n'));
  fs.writeFileSync(filePath, isCRLF ? updated.replace(/\n/g, '\r\n') : updated, 'utf8');
  console.log('Successfully added GET /api/violations/my-reports endpoint!');
} else {
  console.error('Target not found in violationsGovernance.js');
}

