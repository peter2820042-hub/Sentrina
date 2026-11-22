// ============ HOMEOWNERS ROUTES ============
// CRUD operations for homeowners

import express from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from '../config/db.js';
import { createNotification, broadcastToAdminsAndStaff } from './notifications.js';
import { requireAdmin, requireAdminOrStaff, requireAnyAuthenticated } from '../middlewares/auth.js';
import { logAudit } from '../utils/helpers.js';
import { validateSentrinaBlockLot } from '../utils/subdivisionLots.js';

const router = express.Router();

const generateRandomString = (len = 8) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

const mapHomeowner = (r) => ({
  id: r.id,
  username: r.username,
  firstName: r.first_name,
  lastName: r.last_name,
  fullName: r.full_name,
  lotNumber: r.lot_number,
  block: r.block,
  propertyOwnershipType: r.property_ownership_type || 'Homeowner',
  email: r.email,
  phone: r.phone,
  role: r.role,
  status: r.status,
  dateRegistered: r.date_registered || r.created_at,
  createdAt: r.created_at || r.date_registered,
  totalOccupants: parseInt(r.total_occupants ?? r.total_members ?? 1, 10) || 1,
  seniorCount: parseInt(r.senior_count_calc ?? r.senior_count ?? 0, 10) || 0,
  pwdCount: parseInt(r.pwd_count_calc ?? r.pwd_count ?? 0, 10) || 0,
});

const generateUsername = (fullName) => {
  const sanitized = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return sanitized || 'user';
};

async function resolveUniqueHomeownerUsername(baseUsername, block, lotNumber) {
  const cleanBase = (baseUsername || 'resident').trim();
  const checkExists = async (candidate) => {
    const r = await pool.query(
      `SELECT 1 FROM homeowners WHERE LOWER(username) = LOWER($1)
       UNION SELECT 1 FROM admins WHERE LOWER(username) = LOWER($1)
       UNION SELECT 1 FROM staffs WHERE LOWER(username) = LOWER($1)`,
      [candidate]
    );
    return r.rows.length > 0;
  };

  if (!(await checkExists(cleanBase))) return cleanBase;
  if (block && lotNumber) {
    const lotCandidate = `${cleanBase}_b${block}l${lotNumber}`;
    if (!(await checkExists(lotCandidate))) return lotCandidate;
  }
  for (let i = 2; i <= 99; i++) {
    const numCandidate = `${cleanBase}${i}`;
    if (!(await checkExists(numCandidate))) return numCandidate;
  }
  return `${cleanBase}_${Date.now().toString().slice(-4)}`;
}

// ============ CLEAR ALL HOMEOWNERS ============
router.delete('/clear-all', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM homeowners');
    res.json({ success: true, message: 'All homeowners cleared' });
  } catch (error) {
    console.error('Error clearing homeowners:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ REGISTER NEW HOMEOWNER (POST /api/homeowners) ============
// This is the main endpoint used by the admin frontend to add new homeowners
router.post('/', requireAdminOrStaff, async (req, res) => {
  const { username, password, full_name, first_name, last_name, lot_number, block, email, phone, property_ownership_type } = req.body;

  try {
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ error: 'Full name is required' });
    }

    let normalizedBlock = block;
    let normalizedLotNumber = lot_number;

    // #10 Master Block & Lot validation
    if (block || lot_number) {
      const lotValidation = validateSentrinaBlockLot(block, lot_number);
      if (!lotValidation.valid) {
        return res.status(400).json({ error: lotValidation.error });
      }
      normalizedBlock = lotValidation.block;
      normalizedLotNumber = lotValidation.lot;
    }

    const baseUsername = username || generateUsername(full_name);
    const finalUsername = await resolveUniqueHomeownerUsername(baseUsername, normalizedBlock, normalizedLotNumber);
    const finalPassword = password || generateRandomString(8);

    const nameParts = (full_name || '').trim().split(/\s+/);
    const finalFirstName = first_name || nameParts[0] || null;
    const finalLastName = last_name || nameParts.slice(1).join(' ') || null;
    const finalFullName = full_name || `${finalFirstName || ''} ${finalLastName || ''}`.trim() || null;
    const ownershipType = property_ownership_type || 'Homeowner';

    // Email format validation (if provided)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check for duplicate email (if provided)
    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE LOWER(email) = LOWER($1)
         UNION SELECT email FROM staffs WHERE LOWER(email) = LOWER($1)
         UNION SELECT email FROM homeowners WHERE LOWER(email) = LOWER($1)
         UNION SELECT email FROM signed_accounts WHERE LOWER(email) = LOWER($1) AND status != 'rejected'`,
        [email]
      );
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }

    // Phone format validation (if provided) - accepts Philippine format (09xxxxxxxxx)
    const cleanPhone = phone ? String(phone).replace(/\s+/g, '') : null;
    if (cleanPhone && !/^09\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Phone must be 11 digits starting with 09 (e.g., 09123456789)' });
    }

    const hashedPassword = await bcrypt.hash(finalPassword, 10);
    const client = await pool.connect();
    let result;
    try {
      await client.query('BEGIN');
      if (normalizedBlock && normalizedLotNumber) {
        await client.query(
          'SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))',
          [normalizedBlock, normalizedLotNumber]
        );
        const checkDup = await client.query(
          'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3',
          [normalizedBlock, normalizedLotNumber, 'active']
        );
        if (checkDup.rows.length > 0) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            error: `Block ${normalizedBlock}, Lot ${normalizedLotNumber} already has an active homeowner`
          });
        }
      }

      result = await client.query(
        `INSERT INTO homeowners (username, password_hash, first_name, last_name, full_name, lot_number, block, email, phone, property_ownership_type, must_change_password, role, status, date_registered, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'homeowner', 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id, username, first_name, last_name, full_name, lot_number, block, email, phone, property_ownership_type, status`,
        [finalUsername.trim(), hashedPassword, finalFirstName, finalLastName, finalFullName, normalizedLotNumber || null, normalizedBlock || null, email || null, cleanPhone || null, ownershipType]
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch((rollbackError) => {
        console.error('Failed to roll back homeowner creation:', rollbackError);
      });
      throw error;
    } finally {
      client.release();
    }

    const newResident = result.rows[0];
    const mappedResident = mapHomeowner(newResident);

    res.status(201).json({
      success: true,
      message: 'Resident registered successfully!',
      user: mappedResident
    });

    setImmediate(async () => {
      const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
      await logAudit({
        userName: req.jwtUser?.username || 'admin',
        userRole: req.jwtUser?.role || 'admin',
        action: 'Create Homeowner',
        module: 'Accounts',
        description: `Created homeowner account @${finalUsername} for ${finalFullName} (Block ${normalizedBlock}, Lot ${normalizedLotNumber})`,
        ipAddress: clientIp,
      }).catch((error) => console.error('Failed to audit homeowner creation:', error));

      try {
        await createNotification(pool, {
          userId: mappedResident.id,
          type: 'announcement',
          title: 'Welcome!',
          message: `Welcome to the community, ${full_name}! Your account has been successfully registered for Lot ${mappedResident.block || 'N/A'}-${mappedResident.lotNumber || 'N/A'}.`,
          relatedId: mappedResident.id,
          relatedType: 'homeowner'
        });
      } catch (notifError) {
        console.error('Failed to create welcome notification:', notifError.message);
      }

      try {
        await broadcastToAdminsAndStaff(pool, {
          type: 'new_homeowner',
          title: 'New Homeowner Registered',
          message: `${full_name} has been registered for Lot ${mappedResident.block || 'N/A'}-${mappedResident.lotNumber || 'N/A'}.`,
          relatedId: mappedResident.id,
          relatedType: 'homeowner',
          actorName: full_name
        });
      } catch (notifError) {
        console.error('Failed to create admin/staff notification:', notifError.message);
      }

      if (email) {
        try {
          const nodemailer = await import('nodemailer');
          const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: parseInt(process.env.EMAIL_PORT) || 587,
            secure: process.env.EMAIL_SECURE === 'true',
            auth: {
              user: process.env.EMAIL_USER,
              pass: process.env.EMAIL_PASS,
            },
          });
          await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to: email,
            subject: 'Your Sentrina Homeowner Account Credentials',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #16a34a;">Homeowner Account Created</h2>
                <p>Hello ${full_name},</p>
                <p>Your <strong>HOMEOWNER</strong> account for <strong>Block ${normalizedBlock || '-'}, Lot ${normalizedLotNumber || '-'}</strong> (${ownershipType}) has been successfully created. Below are your login credentials:</p>
                <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #16a34a; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">HOMEOWNER</span></p>
                  <p style="margin: 8px 0;"><strong>Username:</strong> ${finalUsername}</p>
                  <p style="margin: 8px 0;"><strong>Email Login:</strong> ${email}</p>
                  <p style="margin: 8px 0;"><strong>Temporary Password:</strong> ${finalPassword}</p>
                </div>
                <p>Please login at: <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="color: #2563eb;">${process.env.FRONTEND_URL || 'http://localhost:5173'}</a></p>
                <p style="color: #666; font-size: 14px;">For security reasons, you will be prompted to change your temporary password on your first login.</p>
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;" />
                <p style="color: #999; font-size: 12px;">Sentrina Management System</p>
              </div>
            `,
          });
        } catch (emailError) {
          console.error('Email sending error:', emailError);
        }
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

// ============ GET REGISTERED BLOCKS & LOTS (PRIVACY SAFE FOR CITATIONS / REPORTS) ============
router.get('/blocks-lots', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT 
         TRIM(block) as raw_block,
         TRIM(lot_number) as raw_lot,
         CAST(NULLIF(REGEXP_REPLACE(block, '[^0-9]', '', 'g'), '') AS INTEGER) as num_block,
         CAST(NULLIF(REGEXP_REPLACE(lot_number, '[^0-9]', '', 'g'), '') AS INTEGER) as num_lot
       FROM homeowners 
       WHERE status = 'active' AND block IS NOT NULL AND lot_number IS NOT NULL
       ORDER BY num_block ASC, num_lot ASC`
    );
    res.json(result.rows.map(r => {
      const cleanBlock = r.num_block != null ? String(r.num_block) : r.raw_block;
      const cleanLot = r.num_lot != null ? String(r.num_lot) : r.raw_lot;
      return { block: cleanBlock, lotNumber: cleanLot, lot_number: cleanLot };
    }));
  } catch (error) {
    console.error('Error fetching blocks-lots:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET ALL HOMEOWNERS ============
router.get('/', requireAdminOrStaff, async (req, res) => {
  try {
    const { status } = req.query;
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (status && status.trim()) {
      conditions.push(`h.status = $${paramIndex++}`);
      values.push(status.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT h.id, h.username, h.first_name, h.last_name, h.full_name, h.lot_number, h.block,
              h.property_ownership_type, h.email, h.phone, h.role, h.status, h.date_registered, h.credit_balance,
              h.profile_image, h.emergency_contact, h.emergency_phone, h.emergency_relationship, h.emergency_address,
              h.total_members, h.senior_count, h.pwd_count,
              COALESCE(hm_stats.member_count, 0) AS hm_total,
              COALESCE(hm_stats.senior_count, 0) AS hm_seniors,
              COALESCE(hm_stats.pwd_count, 0) AS hm_pwds
       FROM homeowners h
       LEFT JOIN (
         SELECT homeowner_id,
                COUNT(*)::int AS member_count,
                COUNT(*) FILTER (WHERE COALESCE(age, 0) >= 60 OR LOWER(COALESCE(relation, '')) = 'senior')::int AS senior_count,
                COUNT(*) FILTER (WHERE is_pwd = TRUE)::int AS pwd_count
         FROM household_members
         WHERE deleted_at IS NULL
         GROUP BY homeowner_id
       ) hm_stats ON hm_stats.homeowner_id = h.id
       ${whereClause}
       ORDER BY h.id`,
      values
    );
    // Map to frontend format (snake_case to camelCase)
    const mapped = result.rows.map(r => {
      const totalOccupants = Math.max(1, parseInt(r.total_members || 0, 10), parseInt(r.hm_total || 0, 10));
      const seniorCount = Math.max(parseInt(r.senior_count || 0, 10), parseInt(r.hm_seniors || 0, 10));
      const pwdCount = Math.max(parseInt(r.pwd_count || 0, 10), parseInt(r.hm_pwds || 0, 10));
      return {
        id: r.id,
        username: r.username,
        fullName: r.full_name,
        lotNumber: r.lot_number,
        block: r.block,
        propertyOwnershipType: r.property_ownership_type || 'Homeowner',
        email: r.email,
        phone: r.phone,
        role: r.role,
        status: r.status || 'active',
        dateRegistered: r.date_registered,
        creditBalance: parseFloat(r.credit_balance || 0),
        profileImage: r.profile_image || null,
        emergencyContact: r.emergency_contact || '',
        emergencyPhone: r.emergency_phone || '',
        emergencyRelationship: r.emergency_relationship || '',
        emergencyAddress: r.emergency_address || '',
        totalOccupants,
        seniorCount,
        pwdCount
      };
    });
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching homeowners:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ SEARCH HOMEOWNERS ============
// Search homeowners by full_name, block, and/or lot (filters combined with AND)
router.get('/search', requireAdminOrStaff, async (req, res) => {
  try {
    const { full_name, block, lot } = req.query;
    
    // Build filter conditions with AND logic
    const conditions = [];
    const values = [];
    let paramIndex = 1;
    
    if (full_name && full_name.trim()) {
      conditions.push(`full_name ILIKE $${paramIndex++}`);
      values.push(`%${full_name.trim()}%`);
    }
    
    if (block && block.trim()) {
      conditions.push(`block ILIKE $${paramIndex++}`);
      values.push(`%${block.trim()}%`);
    }
    
    if (lot && lot.trim()) {
      conditions.push(`lot_number ILIKE $${paramIndex++}`);
      values.push(`%${lot.trim()}%`);
    }
    
    let result;
    if (conditions.length === 0) {
      // No filters - return all homeowners (limited)
      result = await pool.query(
        `SELECT id, first_name, last_name, full_name, lot_number, block, property_ownership_type, email, phone, role, status, date_registered
         FROM homeowners
         ORDER BY full_name
         LIMIT 50`
      );
    } else {
      // Apply filters combined with AND
      const whereClause = conditions.join(' AND ');
      result = await pool.query(
        `SELECT id, first_name, last_name, full_name, lot_number, block, property_ownership_type, email, phone, role, status, date_registered
         FROM homeowners
         WHERE ${whereClause}
         ORDER BY full_name
         LIMIT 50`,
        values
      );
    }
    
    const mapped = result.rows.map(r => ({
      id: r.id,
      fullName: r.full_name,
      lotNumber: r.lot_number,
      block: r.block,
      propertyOwnershipType: r.property_ownership_type,
      email: r.email,
      phone: r.phone,
      role: r.role,
      status: r.status,
      dateRegistered: r.date_registered
    }));
    
    res.json(mapped);
  } catch (error) {
    console.error('Error searching homeowners:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET SINGLE HOMEOWNER ============
router.get('/:id', requireAdminOrStaff, async (req, res) => {
  try {
      const result = await pool.query(
        'SELECT id, username, first_name, last_name, full_name, lot_number, block, email, phone, role, status, date_registered FROM homeowners WHERE id = $1',
        [req.params.id]
      );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    const homeowner = result.rows[0];
    // Map to camelCase for consistency
    res.json({
      id: homeowner.id,
      username: homeowner.username,
      fullName: homeowner.full_name,
      lotNumber: homeowner.lot_number,
      block: homeowner.block,
      email: homeowner.email,
      phone: homeowner.phone,
      role: homeowner.role,
      status: homeowner.status,
      dateRegistered: homeowner.date_registered
    });
  } catch (error) {
    console.error('Error fetching homeowner:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE HOMEOWNER ============
router.put('/:id', requireAdminOrStaff, async (req, res) => {
  const { full_name, lot_number, block, email, phone, role, status } = req.body;
  
  try {
    if (block || lot_number) {
      const lotValidation = validateSentrinaBlockLot(block, lot_number);
      if (!lotValidation.valid) {
        return res.status(400).json({ error: lotValidation.error });
      }
    }

    const result = await pool.query(
      `UPDATE homeowners
       SET full_name = $1, lot_number = $2, block = $3, email = $4, phone = $5, role = $6, status = $7, updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [full_name, lot_number, block, email, phone, role, status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    res.json(mapHomeowner(result.rows[0]));
  } catch (error) {
    console.error('Error updating homeowner:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE HOMEOWNER BY USERNAME ============
router.put('/by-username/:username', requireAdminOrStaff, async (req, res) => {
  const { username } = req.params;
  const { lot_number, block, full_name, email, phone, role, status } = req.body;
  
  try {
    const result = await pool.query(
      `UPDATE homeowners
       SET lot_number = COALESCE($1, lot_number),
           block = COALESCE($2, block),
           full_name = COALESCE($3, full_name),
           email = COALESCE($4, email),
           phone = COALESCE($5, phone),
           role = COALESCE($6, role),
           status = COALESCE($7, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE username = $8
       RETURNING *`,
      [lot_number, block, full_name, email, phone, role, status, username]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    res.json(mapHomeowner(result.rows[0]));
  } catch (error) {
    console.error('Error updating resident:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ TOGGLE HOMEOWNER ACCOUNT STATUS (Active / Inactive Move-Out) ============
router.put('/:id/status', requireAdminOrStaff, async (req, res) => {
  const { status } = req.body;
  const normalizedStatus = (status || '').toLowerCase().trim();
  if (!['active', 'inactive'].includes(normalizedStatus)) {
    return res.status(400).json({ error: 'Status must be active or inactive' });
  }

  try {
    const existingRes = await pool.query('SELECT * FROM homeowners WHERE id = $1', [req.params.id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    const homeowner = existingRes.rows[0];

    // If reactivating, ensure no other active homeowner occupies the same Block & Lot
    if (normalizedStatus === 'active' && homeowner.block && homeowner.lot_number) {
      const conflictRes = await pool.query(
        `SELECT id, full_name FROM homeowners
         WHERE block = $1 AND lot_number = $2 AND status = 'active' AND id != $3`,
        [homeowner.block, homeowner.lot_number, homeowner.id]
      );
      if (conflictRes.rows.length > 0) {
        return res.status(400).json({
          error: `Block ${homeowner.block}, Lot ${homeowner.lot_number} is currently occupied by another active account (${conflictRes.rows[0].full_name}).`
        });
      }
    }

    const result = await pool.query(
      `UPDATE homeowners
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [normalizedStatus, req.params.id]
    );
    const updated = result.rows[0];

    const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    await logAudit({
      userName: req.jwtUser?.username || 'admin',
      userRole: req.jwtUser?.role || 'admin',
      action: normalizedStatus === 'active' ? 'Reactivate Homeowner' : 'Deactivate Homeowner (Move-Out)',
      module: 'Accounts',
      description: `Changed status of @${updated.username} (${updated.full_name}, Block ${updated.block || '-'}, Lot ${updated.lot_number || '-'}) to ${normalizedStatus}`,
      ipAddress: clientIp,
    }).catch(() => {});

    res.json({
      success: true,
      message: normalizedStatus === 'active'
        ? 'Homeowner account reactivated successfully.'
        : 'Homeowner account marked as inactive (Moved Out).',
      homeowner: mapHomeowner(updated)
    });
  } catch (error) {
    console.error('Error toggling homeowner status:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE PASSWORD ============
router.put('/:id/password', requireAdminOrStaff, async (req, res) => {
  const { password } = req.body;
  
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `UPDATE homeowners SET password_hash = $1, must_change_password = FALSE, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING id, username, full_name`,
      [hash, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    res.json({ success: true, message: 'Password updated successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Error updating homeowner password:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE HOMEOWNER (#7 Clearance Check + Audit Log) ============
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const existingRes = await pool.query('SELECT * FROM homeowners WHERE id = $1', [req.params.id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    const homeowner = existingRes.rows[0];

    // #7 Check for unpaid bills or unresolved violations before deleting homeowner account
    if (homeowner.lot_number) {
      const unpaidBillsRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM bills
         WHERE lot_number = $1 AND ($2::text IS NULL OR block = $2)
           AND LOWER(COALESCE(status, '')) IN ('unpaid', 'overdue', 'pending')`,
        [homeowner.lot_number, homeowner.block || null]
      ).catch(() => ({ rows: [{ cnt: 0 }] }));

      const unpaidViolationsRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM violations
         WHERE lot_number = $1 AND ($2::text IS NULL OR block = $2)
           AND LOWER(COALESCE(status, '')) IN ('unpaid', 'overdue', 'pending', 'issued')`,
        [homeowner.lot_number, homeowner.block || null]
      ).catch(() => ({ rows: [{ cnt: 0 }] }));

      const unpaidBills = unpaidBillsRes.rows[0]?.cnt || 0;
      const unpaidViolations = unpaidViolationsRes.rows[0]?.cnt || 0;

      if ((unpaidBills > 0 || unpaidViolations > 0) && req.query.force !== 'true') {
        return res.status(400).json({
          error: `Cannot delete ${homeowner.full_name || homeowner.username} (Block ${homeowner.block || '-'}, Lot ${homeowner.lot_number}): ${unpaidBills} unpaid bill(s) and ${unpaidViolations} unresolved violation(s) must be settled first.`
        });
      }
    }

    const result = await pool.query('DELETE FROM homeowners WHERE id = $1 RETURNING *', [req.params.id]);
    const deleted = result.rows[0];

    // Also delete corresponding signed_accounts record
    if (deleted.email) {
      await pool.query('DELETE FROM signed_accounts WHERE LOWER(email) = LOWER($1)', [deleted.email]);
    } else {
      await pool.query('DELETE FROM signed_accounts WHERE LOWER(username) = LOWER($1)', [deleted.username]);
    }

    const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    await logAudit({
      userName: req.jwtUser?.username || 'admin',
      userRole: req.jwtUser?.role || 'admin',
      action: 'Delete Homeowner',
      module: 'Accounts',
      description: `Deleted homeowner account @${deleted.username} (${deleted.full_name}, Block ${deleted.block || '-'}, Lot ${deleted.lot_number || '-'})`,
      ipAddress: clientIp,
    }).catch(() => {});

    res.json({ success: true, message: 'Homeowner deleted' });
  } catch (error) {
    console.error('Error deleting homeowner:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
