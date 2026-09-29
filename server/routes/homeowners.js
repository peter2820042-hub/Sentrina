// ============ HOMEOWNERS ROUTES ============
// CRUD operations for homeowners

import express from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from '../config/db.js';
import { createNotification, broadcastToAdminsAndStaff } from './notifications.js';

const router = express.Router();

const mapHomeowner = (r) => ({
  id: r.id,
  username: r.username,
  firstName: r.first_name,
  lastName: r.last_name,
  fullName: r.full_name,
  lotNumber: r.lot_number,
  block: r.block,
  phase: r.phase,
  propertyOwnershipType: r.property_ownership_type,
  email: r.email,
  phone: r.phone,
  role: r.role,
  status: r.status,
  dateRegistered: r.date_registered
});

const generateUsername = (fullName) => {
  const sanitized = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return sanitized || 'user';
};

// ============ CLEAR ALL HOMEOWNERS ============
router.delete('/clear-all', async (req, res) => {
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
router.post('/', async (req, res) => {
  const { username, password, full_name, first_name, last_name, lot_number, block, email, phone } = req.body;

  try {
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ error: 'Full name is required' });
    }

    const finalUsername = username || generateUsername(full_name);
    const finalPassword = password || generateRandomString(12);

    const nameParts = (full_name || '').trim().split(/\s+/);
    const finalFirstName = first_name || nameParts[0] || null;
    const finalLastName = last_name || nameParts.slice(1).join(' ') || null;
    const finalFullName = full_name || `${finalFirstName || ''} ${finalLastName || ''}`.trim() || null;

    // Email format validation (if provided)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check for duplicate email (if provided)
    if (email) {
      const checkEmail = await pool.query(
        `SELECT email FROM admins WHERE email = $1
         UNION SELECT email FROM staffs WHERE email = $1
         UNION SELECT email FROM homeowners WHERE email = $1
         UNION SELECT email FROM signed_accounts WHERE email = $1`,
        [email]
      );
      if (checkEmail.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already registered' });
      }
    }

    // Phone format validation (if provided) - accepts Philippine format (09xxxxxxxxx)
    if (phone && !/^09\d{9}$/.test(phone)) {
      return res.status(400).json({ error: 'Phone must be 11 digits starting with 09 (e.g., 09123456789)' });
    }

    // Check for duplicate block + lot combination (only active homeowners)
    if (block && lot_number) {
      const checkDup = await pool.query(
        'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3',
        [block, lot_number, 'active']
      );
      if (checkDup.rows.length > 0) {
        return res.status(400).json({ error: `Block ${block}, Lot ${lot_number} already has an active homeowner` });
      }
    }

    // Check for duplicate username
    const checkUser = await pool.query('SELECT id FROM homeowners WHERE username = $1', [finalUsername]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    // Send credentials email before hashing password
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

        const mailOptions = {
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to: email,
          subject: 'Your Sentrina Homeowner Account Credentials',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">Homeowner Account Created</h2>
              <p>Hello ${full_name},</p>
              <p>Your <strong>HOMEOWNER</strong> account has been successfully created. Below are your login credentials:</p>
              <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #16a34a; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">HOMEOWNER</span></p>
                <p style="margin: 8px 0;"><strong>Username:</strong> ${finalUsername}</p>
                <p style="margin: 8px 0;"><strong>Password:</strong> ${finalPassword}</p>
              </div>
              <p>Please login at: <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="color: #2563eb;">${process.env.FRONTEND_URL || 'http://localhost:5173'}</a></p>
              <p style="color: #666; font-size: 14px;">For security reasons, we recommend changing your password after your first login.</p>
              <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;" />
              <p style="color: #999; font-size: 12px;">Sentrina Management System</p>
            </div>
          `,
        };

        await transporter.sendMail(mailOptions);
      } catch (emailError) {
        console.error('Email sending error:', emailError);
      }
    }

    const hashedPassword = await bcrypt.hash(finalPassword, 10);

    const result = await pool.query(
      `INSERT INTO homeowners (username, password_hash, first_name, last_name, full_name, lot_number, block, email, phone, role, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'homeowner', 'active')
       RETURNING id, username, first_name, last_name, full_name, lot_number, block, email, phone, status`,
      [finalUsername.trim(), hashedPassword, finalFirstName, finalLastName, finalFullName, lot_number || null, block || null, email || null, phone || null]
    );

    const newResident = result.rows[0];
    const mappedResident = mapHomeowner(newResident);
    
    // Create welcome notification for the new homeowner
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
      // Don't fail the registration if notification fails
    }

    // Notify admins and staffs about new homeowner registration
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
    
    res.status(201).json({
      success: true,
      message: 'Resident registered successfully!',
      user: mappedResident
    });
  } catch (error) {
    console.error('Register error:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

// ============ GET ALL HOMEOWNERS ============
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (status && status.trim()) {
      conditions.push(`status = $${paramIndex++}`);
      values.push(status.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT id, username, first_name, last_name, full_name, lot_number, block, phase, property_ownership_type, email, phone, role, status, date_registered
       FROM homeowners
       ${whereClause}
       ORDER BY id`,
      values
    );
    // Map to frontend format (snake_case to camelCase)
    const mapped = result.rows.map(r => ({
      id: r.id,
      username: r.username,
      fullName: r.full_name,
      lotNumber: r.lot_number,
      block: r.block,
      phase: r.phase,
      propertyOwnershipType: r.property_ownership_type,
      email: r.email,
      phone: r.phone,
      role: r.role,
      status: r.status,
      dateRegistered: r.date_registered
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching homeowners:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ SEARCH HOMEOWNERS ============
// Search homeowners by full_name, block, and/or lot (filters combined with AND)
router.get('/search', async (req, res) => {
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
        `SELECT id, first_name, last_name, full_name, lot_number, block, phase, property_ownership_type, email, phone, role, status, date_registered
         FROM homeowners
         ORDER BY full_name
         LIMIT 50`
      );
    } else {
      // Apply filters combined with AND
      const whereClause = conditions.join(' AND ');
      result = await pool.query(
        `SELECT id, first_name, last_name, full_name, lot_number, block, phase, property_ownership_type, email, phone, role, status, date_registered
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
      phase: r.phase,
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
router.get('/:id', async (req, res) => {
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
router.put('/:id', async (req, res) => {
  const { full_name, lot_number, block, email, phone, role, status } = req.body;
  
  try {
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
router.put('/by-username/:username', async (req, res) => {
  const { username } = req.params;
  const { lot_number, block, phase, full_name, email, phone, role, status } = req.body;
  
  try {
    const result = await pool.query(
      `UPDATE homeowners
       SET lot_number = COALESCE($1, lot_number),
           block = COALESCE($2, block),
           phase = COALESCE($3, phase),
           full_name = COALESCE($4, full_name),
           email = COALESCE($5, email),
           phone = COALESCE($6, phone),
           role = COALESCE($7, role),
           status = COALESCE($8, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE username = $9
       RETURNING *`,
      [lot_number, block, phase, full_name, email, phone, role, status, username]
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

// ============ UPDATE PASSWORD ============
router.put('/:id/password', async (req, res) => {
  const { password } = req.body;
  
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `UPDATE homeowners SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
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

// ============ DELETE HOMEOWNER ============
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM homeowners WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Homeowner not found' });
    }
    res.json({ success: true, message: 'Homeowner deleted' });
  } catch (error) {
    console.error('Error deleting homeowner:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
