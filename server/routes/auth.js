// ============ AUTHENTICATION ROUTES ============
// Login, Register, Logout endpoints

import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { loginSchema, registerSchema, updateAccountSchema, validate } from '../utils/validate.js';
import { logAudit } from '../utils/helpers.js';
import { requireAdmin } from '../middlewares/auth.js';

const router = express.Router();

// ============ LOGIN ============
router.post('/login', validate(loginSchema), async (req, res) => {
  const { username, password } = req.validatedBody;

  try {
    let user = null;
    let role = null;
    let passwordHash = null;

    const normalizedUsername = username.trim();

    let result = await pool.query(
      'SELECT id, username, password_hash, email, phone, profile_image FROM admins WHERE username = $1 AND status = $2',
      [normalizedUsername, 'active']
    );

    if (result.rows.length > 0) {
      user = result.rows[0];
      role = 'admin';
      passwordHash = user.password_hash;
    } else {
      result = await pool.query(
        'SELECT id, username, password_hash, email, phone, profile_image, position FROM staffs WHERE username = $1 AND status = $2',
        [normalizedUsername, 'active']
      );

      if (result.rows.length > 0) {
        user = result.rows[0];
        role = 'staff';
        passwordHash = user.password_hash;
      } else {
        result = await pool.query(
          'SELECT id, username, password_hash, email, phone, profile_image, position FROM guards WHERE username = $1 AND status = $2',
          [normalizedUsername, 'active']
        );

        if (result.rows.length > 0) {
          user = result.rows[0];
          role = 'guard';
          passwordHash = user.password_hash;
        } else {
          result = await pool.query(
            'SELECT id, username, password_hash, email, phone, profile_image, full_name, lot_number, block, phase FROM homeowners WHERE username = $1 AND status = $2',
            [normalizedUsername, 'active']
          );

          if (result.rows.length > 0) {
            user = result.rows[0];
            role = 'homeowner';
            passwordHash = user.password_hash;
          }
        }
      }
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const validPassword = await bcrypt.compare(password, passwordHash);

    if (validPassword) {
      if (role === 'admin') {
        await pool.query('UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } else if (role === 'staff') {
        await pool.query('UPDATE staffs SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } else if (role === 'guard') {
        await pool.query('UPDATE guards SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } else {
        await pool.query('UPDATE homeowners SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      }

      const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
      await logAudit({
        userName: user.username, userRole: role, action: 'Login',
        module: 'Authentication', description: 'Logged in', ipAddress: clientIp,
        profileImage: user.profile_image || null,
      });

      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          email: user.email,
          role: role,
          lotNumber: user.lot_number || null,
          block: user.block || null,
          fullName: role === 'homeowner' ? (user.full_name || user.username) : user.username,
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email || '',
          role: role,
          fullName: user.username,
          phone: user.phone || '',
          lotNumber: user.lot_number || '',
          block: user.block || '',
          phase: user.phase || '',
          position: user.position || '',
          profileImage: user.profile_image || null
        }
      });
    } else {
      res.status(401).json({ error: 'Invalid username or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ REGISTER ============
router.post('/register', validate(registerSchema), async (req, res) => {
  const { username, password, role, lot_number, block, email, phone, position, full_name } = req.validatedBody;
   
  const normalizedRole = role.toString().trim();

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    let result;

    if (normalizedRole === 'admin') {
      result = await pool.query(
        `INSERT INTO admins (username, password_hash, email, phone, position, status) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, position`,
        [username, hashedPassword, email || null, phone || null, position || 'Administrator', 'active']
      );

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
            subject: 'Your Sentrina Admin Account Credentials',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #dc2626;">Admin Account Created</h2>
                <p>Hello ${username},</p>
                <p>Your <strong>ADMIN</strong> account has been successfully created. Below are your login credentials:</p>
                <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #dc2626; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">ADMIN</span></p>
                  <p style="margin: 8px 0;"><strong>Username:</strong> ${username}</p>
                  <p style="margin: 8px 0;"><strong>Password:</strong> ${password}</p>
                </div>
                <p>Please login at: <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="color: #dc2626;">${process.env.FRONTEND_URL || 'http://localhost:5173'}</a></p>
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
    } else if (normalizedRole === 'staff') {
      result = await pool.query(
        `INSERT INTO staffs (username, password_hash, email, phone, position, status) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, position`,
        [username, hashedPassword, email || null, phone || null, position || 'Staff', 'active']
      );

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
            subject: 'Your Sentrina Staff Account Credentials',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2563eb;">Staff Account Created</h2>
                <p>Hello ${username},</p>
                <p>Your <strong>STAFF</strong> account has been successfully created. Below are your login credentials:</p>
                <div style="background-color: #eff6ff; border-left: 4px solid #2563eb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #2563eb; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">STAFF</span></p>
                  <p style="margin: 8px 0;"><strong>Username:</strong> ${username}</p>
                  <p style="margin: 8px 0;"><strong>Password:</strong> ${password}</p>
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
    } else if (normalizedRole === 'guard') {
      result = await pool.query(
        `INSERT INTO guards (username, password_hash, email, phone, position, status) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, username, position`,
        [username, hashedPassword, email || null, phone || null, position || 'Guard', 'active']
      );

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
            subject: 'Your Sentrina Guard Account Credentials',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #16a34a;">Guard Account Created</h2>
                <p>Hello ${username},</p>
                <p>Your <strong>GUARD</strong> account has been successfully created. Below are your login credentials:</p>
                <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #16a34a; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">GUARD</span></p>
                  <p style="margin: 8px 0;"><strong>Username:</strong> ${username}</p>
                  <p style="margin: 8px 0;"><strong>Password:</strong> ${password}</p>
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
    } else {
      if (block && lot_number) {
        const checkDupSigned = await pool.query(
          'SELECT id FROM signed_accounts WHERE block = $1 AND lot_number = $2 AND status != $3',
          [block, lot_number, 'rejected']
        );
        if (checkDupSigned.rows.length > 0) {
          return res.status(400).json({ error: `Block ${block}, Lot ${lot_number} already has a pending registration` });
        }

        const checkDupHomeowner = await pool.query(
          'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3',
          [block, lot_number, 'active']
        );
        if (checkDupHomeowner.rows.length > 0) {
          return res.status(400).json({ error: `Block ${block}, Lot ${lot_number} already has an active homeowner account` });
        }
      }

      result = await pool.query(
        `INSERT INTO signed_accounts (username, password_hash, full_name, lot_number, block, email, phone, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending') RETURNING id, username, full_name, lot_number, block, email, phone, status`,
        [username, hashedPassword, full_name || username, lot_number || null, block || null, email || null, phone || null]
      );
    }
     
     res.json({ 
       success: true, 
       user: result.rows[0],
       role: normalizedRole
     });
  } catch (error) {
    console.error('Register error:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

// ============ LOGOUT ============
router.post('/logout', async (req, res) => {
  try {
    const { user, profile_image } = req.body;
    

    
    const displayName = user?.username || 'Unknown';
    
    if (displayName && displayName !== 'Unknown') {
      const clientIp = req.headers['x-forwarded-for'] || req.connection?.remoteAddress || req.socket?.remoteAddress || 'unknown';
      
      await logAudit({
        userName: displayName, userRole: user?.role || 'unknown', action: 'Logout',
        module: 'Authentication', description: 'User logged out successfully', ipAddress: clientIp,
        profileImage: profile_image || null,
      });
    }
    
    res.json({ success: true, message: 'Logout logged successfully' });
  } catch (error) {
    console.error('Error logging logout:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET ALL ACCOUNTS ============
router.get('/accounts', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;
    const roleFilter = req.query.role;

    let adminsPromise = Promise.resolve({ rows: [] });
    let staffsPromise = Promise.resolve({ rows: [] });
    let guardsPromise = Promise.resolve({ rows: [] });
    let homeownersPromise = Promise.resolve({ rows: [] });

    if (!roleFilter || roleFilter === 'admin') {
      adminsPromise = pool.query(
        'SELECT id, username, email, phone, position, profile_image, status, created_at FROM admins ORDER BY created_at DESC'
      );
    }
    if (!roleFilter || roleFilter === 'staff') {
      staffsPromise = pool.query(
        'SELECT id, username, email, phone, position, profile_image, status, created_at FROM staffs ORDER BY created_at DESC'
      );
    }
    if (!roleFilter || roleFilter === 'guard') {
      guardsPromise = pool.query(
        'SELECT id, username, email, phone, position, profile_image, status, created_at FROM guards ORDER BY created_at DESC'
      );
    }
    if (!roleFilter || roleFilter === 'homeowner') {
      homeownersPromise = pool.query(
        'SELECT id, username, full_name, lot_number, block, phase, email, phone, profile_image, status, created_at FROM homeowners ORDER BY created_at DESC'
      );
    }

    const [adminsResult, staffsResult, guardsResult, homeownersResult] = await Promise.all([
      adminsPromise, staffsPromise, guardsPromise, homeownersPromise
    ]);

    const accounts = [
      ...adminsResult.rows.map(admin => ({
        id: admin.id,
        username: admin.username,
        fullName: admin.username,
        email: admin.email,
        phone: admin.phone,
        position: admin.position,
        profileImage: admin.profile_image,
        status: admin.status,
        createdAt: admin.created_at,
        role: 'admin',
        lotNumber: null,
        block: null
      })),
      ...staffsResult.rows.map(staff => ({
        id: staff.id,
        username: staff.username,
        fullName: staff.username,
        email: staff.email,
        phone: staff.phone,
        position: staff.position,
        profileImage: staff.profile_image,
        status: staff.status,
        createdAt: staff.created_at,
        role: 'staff',
        lotNumber: null,
        block: null
      })),
      ...guardsResult.rows.map(guard => ({
        id: guard.id,
        username: guard.username,
        fullName: guard.username,
        email: guard.email,
        phone: guard.phone,
        position: guard.position,
        profileImage: guard.profile_image,
        status: guard.status,
        createdAt: guard.created_at,
        role: 'guard',
        lotNumber: null,
        block: null
      })),
      ...homeownersResult.rows.map(homeowner => ({
        id: homeowner.id,
        username: homeowner.username,
        fullName: homeowner.full_name,
        email: homeowner.email,
        phone: homeowner.phone,
        position: null,
        profileImage: homeowner.profile_image,
        status: homeowner.status,
        createdAt: homeowner.created_at,
        role: 'homeowner',
        lotNumber: homeowner.lot_number,
        block: homeowner.block
      }))
    ];

    const total = accounts.length;
    const start = (page - 1) * limit;
    const paginatedAccounts = accounts.slice(start, start + limit);

    res.json({ 
      success: true, 
      accounts: paginatedAccounts,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET SIGNED ACCOUNTS ==========
router.get('/signed-accounts', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, full_name, lot_number, block, email, phone, status, created_at FROM signed_accounts ORDER BY created_at DESC'
    );
    const accounts = result.rows.map(acc => ({
      id: acc.id,
      username: acc.username,
      fullName: acc.full_name,
      lotNumber: acc.lot_number,
      block: acc.block,
      email: acc.email,
      phone: acc.phone,
      status: acc.status,
      createdAt: acc.created_at,
      role: 'homeowner'
    }));
    res.json({ success: true, accounts });
  } catch (error) {
    console.error('Error fetching signed accounts:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ APPROVE SIGNED ACCOUNT ==========
router.post('/signed-accounts/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const signedAccount = await pool.query('SELECT * FROM signed_accounts WHERE id = $1', [id]);

    if (signedAccount.rows.length === 0) {
      return res.status(404).json({ error: 'Signed account not found' });
    }

    const acc = signedAccount.rows[0];

    const generatePassword = () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
      let pwd = ''
      for (let i = 0; i < 8; i++) {
        pwd += chars[Math.floor(Math.random() * chars.length)]
      }
      return pwd
    }

    const newPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const nameParts = (acc.full_name || '').trim().split(/\s+/);
    const accFirstName = nameParts[0] || null;
    const accLastName = nameParts.slice(1).join(' ') || null;

    const result = await pool.query(
      `INSERT INTO homeowners (username, password_hash, first_name, last_name, full_name, lot_number, block, email, phone, role, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'homeowner', 'active') RETURNING id, username, first_name, last_name, full_name, lot_number, block, email, phone, status`,
      [acc.username, hashedPassword, accFirstName, accLastName, acc.full_name, acc.lot_number, acc.block, acc.email, acc.phone]
    );

    if (acc.email) {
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
          to: acc.email,
          subject: 'Your Sentrina Account Has Been Approved',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">Account Approved!</h2>
              <p>Hello ${acc.full_name},</p>
              <p>Your <strong>HOMEOWNER</strong> account has been approved. Below are your login credentials:</p>
              <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #16a34a; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">HOMEOWNER</span></p>
                <p style="margin: 8px 0;"><strong>Username:</strong> ${acc.username}</p>
                <p style="margin: 8px 0;"><strong>Password:</strong> ${newPassword}</p>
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

    await pool.query('UPDATE signed_accounts SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', ['approved', id]);

    res.json({ success: true, user: result.rows[0], message: 'Account approved successfully' });
  } catch (error) {
    console.error('Error approving account:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ REJECT SIGNED ACCOUNT ==========
router.post('/signed-accounts/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const signedAccount = await pool.query('SELECT * FROM signed_accounts WHERE id = $1', [id]);
    
    if (signedAccount.rows.length === 0) {
      return res.status(404).json({ error: 'Signed account not found' });
    }

    await pool.query('UPDATE signed_accounts SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', ['rejected', id]);

    res.json({ success: true, message: 'Account rejected successfully' });
  } catch (error) {
    console.error('Error rejecting account:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/check-block-lot', async (req, res) => {
  const { block, lot_number } = req.query;

  if (!block || !lot_number) {
    return res.status(400).json({ error: 'Block and lot number are required' });
  }

  try {
    const checkDupSigned = await pool.query(
      'SELECT id FROM signed_accounts WHERE block = $1 AND lot_number = $2 AND status != $3',
      [block, lot_number, 'rejected']
    );

    const checkDupHomeowner = await pool.query(
      'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3',
      [block, lot_number, 'active']
    );

    const isTaken = checkDupSigned.rows.length > 0 || checkDupHomeowner.rows.length > 0;

    res.json({
      available: !isTaken,
      message: isTaken
        ? `Block ${block}, Lot ${lot_number} is already registered`
        : 'Available'
    });
  } catch (error) {
    console.error('Check block-lot error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/clear-signed-accounts', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM signed_accounts');
    await pool.query('ALTER SEQUENCE signed_accounts_id_seq RESTART WITH 1');
    res.json({ success: true, message: 'Signed accounts cleared successfully' });
  } catch (error) {
    console.error('Error clearing signed accounts:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE STAFF / GUARD ACCOUNT ============
router.put('/accounts/:role/:id', requireAdmin, validate(updateAccountSchema), async (req, res) => {
  const { role, id } = req.params;
  const { email, phone, position, status, password } = req.validatedBody;

  if (!['staff', 'guard'].includes(role)) {
    return res.status(400).json({ error: 'Invalid account role for this endpoint' });
  }

  const tableName = role === 'staff' ? 'staffs' : role === 'guard' ? 'guards' : 'admins';

  try {
    let updateFields = [];
    let values = [];
    let valIndex = 1;

    if (email !== undefined) {
      updateFields.push(`email = $${valIndex++}`);
      values.push(email);
    }
    if (phone !== undefined) {
      updateFields.push(`phone = $${valIndex++}`);
      values.push(phone);
    }
    if (position !== undefined && role !== 'admin') {
      updateFields.push(`position = $${valIndex++}`);
      values.push(position);
    }
    if (status !== undefined) {
      updateFields.push(`status = $${valIndex++}`);
      values.push(status);
    }
    if (password && password.trim().length >= 6) {
      const hashed = await bcrypt.hash(password.trim(), 10);
      updateFields.push(`password_hash = $${valIndex++}`);
      values.push(hashed);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields provided for update' });
    }

    values.push(id);
    const query = `UPDATE ${tableName} SET ${updateFields.join(', ')} WHERE id = $${valIndex} RETURNING id, username, email, phone, position, status`;
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    res.json({ success: true, account: result.rows[0], message: 'Account updated successfully' });
  } catch (error) {
    console.error('Error updating account:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE STAFF / GUARD ACCOUNT ============
router.delete('/accounts/:role/:id', requireAdmin, async (req, res) => {
  const { role, id } = req.params;

  if (!['admin', 'staff', 'guard'].includes(role)) {
    return res.status(400).json({ error: 'Invalid account role for deletion' });
  }

  const tableName = role === 'admin' ? 'admins' : role === 'staff' ? 'staffs' : 'guards';

  try {
    const result = await pool.query(`DELETE FROM ${tableName} WHERE id = $1 RETURNING id, username`, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    res.json({ success: true, message: `${role.toUpperCase()} account deleted successfully` });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;


