// ============ AUTHENTICATION ROUTES ============
// Login, Register, Logout endpoints

import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { loginSchema, registerSchema, updateAccountSchema, validate } from '../utils/validate.js';
import { logAudit } from '../utils/helpers.js';
import { requireAdmin, requireAdminOrStaff } from '../middlewares/auth.js';
import { validateSentrinaBlockLot } from '../utils/subdivisionLots.js';

const router = express.Router();

// ============ BRUTE-FORCE LOGIN LOCKOUT (#16) ============
const loginAttemptsStore = new Map();
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of loginAttemptsStore.entries()) {
    if (now > entry.resetAt) {
      loginAttemptsStore.delete(key);
    }
  }
}, 60 * 1000);

/**
 * Ensure a username is unique across admins, staffs, homeowners, and signed_accounts.
 * If taken, appends a block/lot suffix or sequential counter (#2).
 */
async function resolveUniqueUsername(baseUsername, block, lotNumber, targetTable = 'all') {
  const cleanBase = (baseUsername || 'resident').trim();
  const checkExists = async (candidate) => {
    if (targetTable === 'signed_accounts') {
      const r = await pool.query(
        `SELECT 1 FROM signed_accounts WHERE LOWER(username) = LOWER($1)
         UNION SELECT 1 FROM homeowners WHERE LOWER(username) = LOWER($1)
         UNION SELECT 1 FROM admins WHERE LOWER(username) = LOWER($1)
         UNION SELECT 1 FROM staffs WHERE LOWER(username) = LOWER($1)`,
        [candidate]
      );
      return r.rows.length > 0;
    }
    const r = await pool.query(
      `SELECT 1 FROM homeowners WHERE LOWER(username) = LOWER($1)
       UNION SELECT 1 FROM admins WHERE LOWER(username) = LOWER($1)
       UNION SELECT 1 FROM staffs WHERE LOWER(username) = LOWER($1)`,
      [candidate]
    );
    return r.rows.length > 0;
  };

  if (!(await checkExists(cleanBase))) {
    return cleanBase;
  }

  if (block && lotNumber) {
    const lotCandidate = `${cleanBase}_b${block}l${lotNumber}`;
    if (!(await checkExists(lotCandidate))) {
      return lotCandidate;
    }
  }

  for (let i = 2; i <= 99; i++) {
    const numCandidate = `${cleanBase}${i}`;
    if (!(await checkExists(numCandidate))) {
      return numCandidate;
    }
  }

  return `${cleanBase}_${Date.now().toString().slice(-4)}`;
}

// ============ LOGIN ============
router.post('/login', validate(loginSchema), async (req, res) => {
  const { username, password } = req.validatedBody;

  try {
    const normalizedIdentifier = username.trim();
    const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const lockKey = `${normalizedIdentifier.toLowerCase()}|${clientIp}`;
    const now = Date.now();

    const attemptRecord = loginAttemptsStore.get(lockKey);
    if (attemptRecord && attemptRecord.count >= MAX_LOGIN_ATTEMPTS && now < attemptRecord.resetAt) {
      const minutesLeft = Math.max(1, Math.ceil((attemptRecord.resetAt - now) / 60000));
      return res.status(429).json({
        error: `Too many failed login attempts. Account is temporarily locked for ${minutesLeft} minute(s).`
      });
    }

    let user = null;
    let role = null;
    let passwordHash = null;

    // #2 Allow login via Username OR Email (case-insensitive)
    let result = await pool.query(
      `SELECT id, username, password_hash, email, phone, profile_image
       FROM admins
       WHERE (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)) AND status = $2`,
      [normalizedIdentifier, 'active']
    );

    if (result.rows.length > 0) {
      user = result.rows[0];
      role = 'admin';
      passwordHash = user.password_hash;
    } else {
      result = await pool.query(
        `SELECT id, username, password_hash, email, phone, profile_image, position
         FROM staffs
         WHERE (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)) AND status = $2`,
        [normalizedIdentifier, 'active']
      );

      if (result.rows.length > 0) {
        user = result.rows[0];
        role = 'staff';
        passwordHash = user.password_hash;
      } else {
        result = await pool.query(
          `SELECT id, username, password_hash, email, phone, profile_image, full_name, lot_number, block, must_change_password
           FROM homeowners
           WHERE (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)) AND status = $2`,
          [normalizedIdentifier, 'active']
        );

        if (result.rows.length > 0) {
          user = result.rows[0];
          role = 'homeowner';
          passwordHash = user.password_hash;
        }
      }
    }

    if (!user) {
      // #9 Check if account is inactive in homeowners or pending/rejected in signed_accounts
      const inactiveCheck = await pool.query(
        `SELECT id, username, block, lot_number, status
         FROM homeowners
         WHERE (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)) AND status != 'active'
         LIMIT 1`,
        [normalizedIdentifier]
      );
      if (inactiveCheck.rows.length > 0) {
        return res.status(403).json({
          error: 'Your homeowner account is currently inactive. Please contact the Sentrina HOA Office.'
        });
      }

      const signedCheck = await pool.query(
        `SELECT id, username, block, lot_number, status, rejection_reason
         FROM signed_accounts
         WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)
         ORDER BY created_at DESC
         LIMIT 1`,
        [normalizedIdentifier]
      );
      if (signedCheck.rows.length > 0) {
        const app = signedCheck.rows[0];
        if (app.status === 'pending') {
          return res.status(403).json({
            error: `Your application for Block ${app.block || '-'}, Lot ${app.lot_number || '-'} is still pending admin verification. You will receive an email once approved.`
          });
        }
        if (app.status === 'rejected') {
          const reasonMsg = app.rejection_reason ? ` Reason: ${app.rejection_reason}` : '';
          return res.status(403).json({
            error: `Your registration for Block ${app.block || '-'}, Lot ${app.lot_number || '-'} was not approved.${reasonMsg}`
          });
        }
      }

      // Record failed attempt & log audit (#16)
      const prev = loginAttemptsStore.get(lockKey);
      const nextCount = prev && now < prev.resetAt ? prev.count + 1 : 1;
      loginAttemptsStore.set(lockKey, { count: nextCount, resetAt: now + LOCKOUT_WINDOW_MS });

      await logAudit({
        userName: normalizedIdentifier,
        userRole: 'unknown',
        action: 'Failed Login',
        module: 'Authentication',
        description: `Failed login attempt (${nextCount}/${MAX_LOGIN_ATTEMPTS}) — user not found`,
        ipAddress: clientIp,
        status: 'failed',
      }).catch(() => {});

      return res.status(401).json({ error: 'Invalid username/email or password' });
    }

    const validPassword = await bcrypt.compare(password, passwordHash);

    if (validPassword) {
      loginAttemptsStore.delete(lockKey);

      if (role === 'admin') {
        await pool.query('UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } else if (role === 'staff') {
        await pool.query('UPDATE staffs SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } else {
        await pool.query('UPDATE homeowners SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      }

      await logAudit({
        userName: user.username, userRole: role, action: 'Login',
        module: 'Authentication', description: 'Logged in', ipAddress: clientIp,
        profileImage: user.profile_image || null,
      });

      const resolvedFullName = role === 'homeowner' ? (user.full_name || user.username) : user.username;

      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          email: user.email,
          role: role,
          lotNumber: user.lot_number || null,
          block: user.block || null,
          fullName: resolvedFullName,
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
          fullName: resolvedFullName,
          phone: user.phone || '',
          lotNumber: user.lot_number || '',
          block: user.block || '',
          position: user.position || '',
          profileImage: user.profile_image || null,
          mustChangePassword: Boolean(user.must_change_password)
        }
      });
    } else {
      // Record failed password attempt & log audit (#16)
      const prev = loginAttemptsStore.get(lockKey);
      const nextCount = prev && now < prev.resetAt ? prev.count + 1 : 1;
      loginAttemptsStore.set(lockKey, { count: nextCount, resetAt: now + LOCKOUT_WINDOW_MS });

      await logAudit({
        userName: user.username,
        userRole: role,
        action: 'Failed Login',
        module: 'Authentication',
        description: `Failed login attempt (${nextCount}/${MAX_LOGIN_ATTEMPTS}) — invalid password`,
        ipAddress: clientIp,
        status: 'failed',
      }).catch(() => {});

      res.status(401).json({ error: 'Invalid username/email or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ REGISTER ============
router.post('/register', validate(registerSchema), async (req, res) => {
  const {
    username,
    password,
    role,
    lot_number,
    block,
    email,
    phone,
    position,
    full_name,
    first_name,
    last_name,
    property_ownership_type,
    proof_document
  } = req.validatedBody;
   
  const normalizedRole = role.toString().trim();

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    let result;

    if (normalizedRole === 'admin') {
      // Check if email already exists
      if (email) {
        const emailCheck = await pool.query(
          `SELECT 1 FROM admins WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM staffs WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM homeowners WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM signed_accounts WHERE LOWER(email) = LOWER($1) AND status != $2
           LIMIT 1`,
          [email, 'rejected']
        );
        if (emailCheck.rows.length > 0) {
          return res.status(400).json({ error: 'Email is already registered' });
        }
      }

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
      if (!first_name?.trim() || !last_name?.trim()) {
        return res.status(400).json({ error: 'First name and last name are required for staff accounts' });
      }

      // Check if email already exists
      if (email) {
        const emailCheck = await pool.query(
          `SELECT 1 FROM staffs WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM admins WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM homeowners WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM signed_accounts WHERE LOWER(email) = LOWER($1) AND status != $2
           LIMIT 1`,
          [email, 'rejected']
        );
        if (emailCheck.rows.length > 0) {
          return res.status(400).json({ error: 'Email is already registered' });
        }
      }

      const staffUsername = await resolveUniqueUsername(username, null, null, 'signed_accounts');
      result = await pool.query(
        `INSERT INTO staffs (username, password_hash, first_name, last_name, email, phone, position, status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, username, first_name, last_name, position`,
        [staffUsername, hashedPassword, first_name.trim(), last_name.trim(), email || null, phone || null, position || 'Staff', 'active']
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
                <p>Hello ${first_name.trim()} ${last_name.trim()},</p>
                <p>Your <strong>STAFF</strong> account has been successfully created. Below are your login credentials:</p>
                <div style="background-color: #eff6ff; border-left: 4px solid #2563eb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #2563eb; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">STAFF</span></p>
                  <p style="margin: 8px 0;"><strong>Username:</strong> ${staffUsername}</p>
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
      // #10 Master Block & Lot Validation for Calamba Sentrina
      if (block || lot_number) {
        const lotValidation = validateSentrinaBlockLot(block, lot_number);
        if (!lotValidation.valid) {
          return res.status(400).json({ error: lotValidation.error });
        }
      }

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

      // Check if email already exists across all account types
      if (email) {
        const emailCheck = await pool.query(
          `SELECT 1 FROM signed_accounts WHERE LOWER(email) = LOWER($1) AND status != $2
           UNION SELECT 1 FROM homeowners WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM admins WHERE LOWER(email) = LOWER($1)
           UNION SELECT 1 FROM staffs WHERE LOWER(email) = LOWER($1)
           LIMIT 1`,
          [email, 'rejected']
        );
        if (emailCheck.rows.length > 0) {
          return res.status(400).json({ error: 'Email is already registered' });
        }
      }

      // #2 Auto-resolve username collisions so residents with same name never fail sign-up
      const collisionSafeUsername = await resolveUniqueUsername(username, block, lot_number, 'signed_accounts');
      const ownershipType = property_ownership_type || 'Homeowner';

      result = await pool.query(
        `INSERT INTO signed_accounts (username, password_hash, full_name, lot_number, block, email, phone, property_ownership_type, proof_document, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
         RETURNING id, username, full_name, lot_number, block, email, phone, property_ownership_type, status`,
        [collisionSafeUsername, hashedPassword, full_name || collisionSafeUsername, lot_number || null, block || null, email || null, phone || null, ownershipType, proof_document || null]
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
    let homeownersPromise = Promise.resolve({ rows: [] });

    if (!roleFilter || roleFilter === 'admin') {
      adminsPromise = pool.query(
        'SELECT id, username, email, phone, position, profile_image, status, created_at FROM admins ORDER BY created_at DESC'
      );
    }
    if (!roleFilter || roleFilter === 'staff') {
      staffsPromise = pool.query(
        'SELECT id, username, first_name, last_name, email, phone, position, profile_image, status, created_at FROM staffs ORDER BY created_at DESC'
      );
    }
    if (!roleFilter || roleFilter === 'homeowner') {
      homeownersPromise = pool.query(
        'SELECT id, username, full_name, lot_number, block, email, phone, profile_image, status, created_at FROM homeowners ORDER BY created_at DESC'
      );
    }

    const [adminsResult, staffsResult, homeownersResult] = await Promise.all([
      adminsPromise, staffsPromise, homeownersPromise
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
        fullName: [staff.first_name, staff.last_name].filter(Boolean).join(' ') || staff.username,
        firstName: staff.first_name,
        lastName: staff.last_name,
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
router.get('/signed-accounts', requireAdminOrStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, username, full_name, lot_number, block, email, phone,
              property_ownership_type, proof_document, rejection_reason, status, created_at
       FROM signed_accounts
       ORDER BY created_at DESC`
    );
    const accounts = result.rows.map(acc => ({
      id: acc.id,
      username: acc.username,
      fullName: acc.full_name,
      lotNumber: acc.lot_number,
      block: acc.block,
      email: acc.email,
      phone: acc.phone,
      propertyOwnershipType: acc.property_ownership_type || 'Homeowner',
      proofDocument: acc.proof_document || null,
      rejectionReason: acc.rejection_reason || null,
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
router.post('/signed-accounts/:id/approve', requireAdminOrStaff, async (req, res) => {
  try {
    const { id } = req.params;
    const signedAccount = await pool.query('SELECT * FROM signed_accounts WHERE id = $1', [id]);

    if (signedAccount.rows.length === 0) {
      return res.status(404).json({ error: 'Signed account not found' });
    }

    const acc = signedAccount.rows[0];

    if (acc.block && acc.lot_number) {
      const lotValidation = validateSentrinaBlockLot(acc.block, acc.lot_number);
      if (!lotValidation.valid) {
        return res.status(400).json({ error: lotValidation.error });
      }

      const checkActiveHomeowner = await pool.query(
        'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3',
        [acc.block, acc.lot_number, 'active']
      );
      if (checkActiveHomeowner.rows.length > 0) {
        return res.status(400).json({ error: `Block ${acc.block}, Lot ${acc.lot_number} already has an active homeowner account` });
      }
    }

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

    const finalUsername = await resolveUniqueUsername(acc.username, acc.block, acc.lot_number, 'homeowners');
    const ownershipType = acc.property_ownership_type || 'Homeowner';

    const result = await pool.query(
      `INSERT INTO homeowners (username, password_hash, first_name, last_name, full_name, lot_number, block, email, phone, property_ownership_type, must_change_password, role, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'homeowner', 'active')
       RETURNING id, username, first_name, last_name, full_name, lot_number, block, email, phone, property_ownership_type, status`,
      [finalUsername, hashedPassword, accFirstName, accLastName, acc.full_name, acc.lot_number, acc.block, acc.email, acc.phone, ownershipType]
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
              <p>Your <strong>HOMEOWNER</strong> account for <strong>Block ${acc.block || '-'}, Lot ${acc.lot_number || '-'}</strong> (${ownershipType}) has been approved. Below are your login credentials:</p>
              <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 8px 0;"><strong>Role:</strong> <span style="background-color: #16a34a; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">HOMEOWNER</span></p>
                <p style="margin: 8px 0;"><strong>Username:</strong> ${finalUsername}</p>
                <p style="margin: 8px 0;"><strong>Email Login:</strong> ${acc.email}</p>
                <p style="margin: 8px 0;"><strong>Temporary Password:</strong> ${newPassword}</p>
              </div>
              <p>Please login at: <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="color: #2563eb;">${process.env.FRONTEND_URL || 'http://localhost:5173'}</a></p>
              <p style="color: #666; font-size: 14px;">For security reasons, you will be prompted to change your temporary password on your first login.</p>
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

    await pool.query('UPDATE signed_accounts SET username = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3', [finalUsername, 'approved', id]);

    const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    await logAudit({
      userName: req.jwtUser?.username || 'admin',
      userRole: req.jwtUser?.role || 'admin',
      action: 'Approve Registration',
      module: 'Accounts',
      description: `Approved homeowner registration for ${acc.full_name} (Block ${acc.block}, Lot ${acc.lot_number})`,
      ipAddress: clientIp,
    }).catch(() => {});

    res.json({ success: true, user: result.rows[0], message: 'Account approved successfully' });
  } catch (error) {
    console.error('Error approving account:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ REJECT SIGNED ACCOUNT (#3) ==========
router.post('/signed-accounts/:id/reject', requireAdminOrStaff, async (req, res) => {
  try {
    const { id } = req.params;
    const reason = (req.body?.reason || '').trim() || 'Application details or residency proof could not be verified by the HOA Office.';
    const signedAccount = await pool.query('SELECT * FROM signed_accounts WHERE id = $1', [id]);
    
    if (signedAccount.rows.length === 0) {
      return res.status(404).json({ error: 'Signed account not found' });
    }

    const acc = signedAccount.rows[0];

    await pool.query(
      'UPDATE signed_accounts SET status = $1, rejection_reason = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['rejected', reason, id]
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
          subject: 'Update on Your Sentrina Registration Application',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #dc2626;">Registration Application Update</h2>
              <p>Hello ${acc.full_name},</p>
              <p>We reviewed your resident registration request for <strong>Block ${acc.block || '-'}, Lot ${acc.lot_number || '-'}</strong>, and we were unable to approve it at this time.</p>
              <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 16px 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; color: #991b1b;"><strong>Reason:</strong> ${reason}</p>
              </div>
              <p style="color: #475569; font-size: 14px;">You may submit a new registration with the correct Block/Lot and residency proof at <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/signup" style="color: #2563eb;">Sentrina Resident Sign Up</a>, or visit the HOA Administration Office for assistance.</p>
              <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;" />
              <p style="color: #999; font-size: 12px;">Sentrina Management System</p>
            </div>
          `,
        };

        await transporter.sendMail(mailOptions);
      } catch (emailError) {
        console.error('Rejection email sending error:', emailError);
      }
    }

    const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    await logAudit({
      userName: req.jwtUser?.username || 'admin',
      userRole: req.jwtUser?.role || 'admin',
      action: 'Reject Registration',
      module: 'Accounts',
      description: `Rejected registration for ${acc.full_name} (Block ${acc.block}, Lot ${acc.lot_number}). Reason: ${reason}`,
      ipAddress: clientIp,
    }).catch(() => {});

    res.json({ success: true, message: 'Account rejected and applicant notified' });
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

  // #10 Master Block & Lot validation against official Calamba Sentrina subdivision map
  const lotValidation = validateSentrinaBlockLot(block, lot_number);
  if (!lotValidation.valid) {
    return res.json({
      available: false,
      message: lotValidation.error
    });
  }

  try {
    const checkDupSigned = await pool.query(
      'SELECT id FROM signed_accounts WHERE block = $1 AND lot_number = $2 AND status != $3',
      [lotValidation.block, lotValidation.lot, 'rejected']
    );

    const checkDupHomeowner = await pool.query(
      'SELECT id FROM homeowners WHERE block = $1 AND lot_number = $2 AND status = $3',
      [lotValidation.block, lotValidation.lot, 'active']
    );

    const isTaken = checkDupSigned.rows.length > 0 || checkDupHomeowner.rows.length > 0;

    res.json({
      available: !isTaken,
      message: isTaken
        ? `Block ${lotValidation.block}, Lot ${lotValidation.lot} is already registered`
        : 'Available'
    });
  } catch (error) {
    console.error('Check block-lot error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GET OCCUPIED LOTS FOR A BLOCK ============
router.get('/check-block-lot/occupied', async (req, res) => {
  const { block } = req.query;

  if (!block) {
    return res.status(400).json({ error: 'Block is required' });
  }

  const lotValidation = validateSentrinaBlockLot(block, '1');
  if (!lotValidation.valid) {
    return res.json({ occupied: [] });
  }

  try {
    const [signedRes, homeownerRes] = await Promise.all([
      pool.query(
        'SELECT lot_number FROM signed_accounts WHERE block = $1 AND status != $2',
        [lotValidation.block, 'rejected']
      ),
      pool.query(
        'SELECT lot_number FROM homeowners WHERE block = $1 AND status = $2',
        [lotValidation.block, 'active']
      ),
    ]);

    const occupied = new Set();
    signedRes.rows.forEach((r) => occupied.add(String(r.lot_number)));
    homeownerRes.rows.forEach((r) => occupied.add(String(r.lot_number)));

    res.json({ occupied: Array.from(occupied) });
  } catch (error) {
    console.error('Get occupied lots error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CHECK EMAIL AVAILABILITY ============
router.get('/check-email', async (req, res) => {
  const { email } = req.query;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  try {
    const result = await pool.query(
      `SELECT 1 FROM signed_accounts WHERE LOWER(email) = LOWER($1) AND status != $2
       UNION SELECT 1 FROM homeowners WHERE LOWER(email) = LOWER($1)
       UNION SELECT 1 FROM admins WHERE LOWER(email) = LOWER($1)
       UNION SELECT 1 FROM staffs WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [email, 'rejected']
    );
    res.json({ taken: result.rows.length > 0 });
  } catch (error) {
    console.error('Check email error:', error);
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

// ============ UPDATE STAFF ACCOUNT ===========
router.put('/accounts/:role/:id', requireAdminOrStaff, validate(updateAccountSchema), async (req, res) => {
  const { role, id } = req.params;
  const { username, email, phone, position, status, password } = req.validatedBody;

  if (role !== 'staff' && role !== 'homeowner') {
    return res.status(400).json({ error: 'Invalid account role for this endpoint' });
  }

  const tableName = role === 'staff' ? 'staffs' : 'homeowners';

  try {
    let updateFields = [];
    let values = [];
    let valIndex = 1;

    if (username !== undefined && username.trim().length >= 3) {
      const cleanUsername = username.trim();
      // Check if username is already taken by another account
      const [checkAdmin, checkStaff, checkHomeowner] = await Promise.all([
        pool.query('SELECT id FROM admins WHERE username = $1', [cleanUsername]),
        pool.query(`SELECT id FROM staffs WHERE username = $1 AND id != $2`, [cleanUsername, role === 'staff' ? id : -1]),
        pool.query(`SELECT id FROM homeowners WHERE username = $1 AND id != $2`, [cleanUsername, role === 'homeowner' ? id : -1])
      ]);

      if (checkAdmin.rows.length > 0 || checkStaff.rows.length > 0 || checkHomeowner.rows.length > 0) {
        return res.status(400).json({ error: 'Username is already taken' });
      }

      updateFields.push(`username = $${valIndex++}`);
      values.push(cleanUsername);
    }

    if (email !== undefined) {
      updateFields.push(`email = $${valIndex++}`);
      values.push(email);
    }
    if (phone !== undefined) {
      updateFields.push(`phone = $${valIndex++}`);
      values.push(phone);
    }
    if (position !== undefined && role === 'staff') {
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
    const returnCols = role === 'staff'
      ? 'id, username, email, phone, position, status'
      : 'id, username, email, phone, full_name, lot_number, block, status';
    const query = `UPDATE ${tableName} SET ${updateFields.join(', ')} WHERE id = $${valIndex} RETURNING ${returnCols}`;
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    res.json({ success: true, account: result.rows[0], message: `${role === 'staff' ? 'Staff' : 'Homeowner'} credentials updated successfully` });
  } catch (error) {
    console.error('Error updating account:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE STAFF ACCOUNT ===========
router.delete('/accounts/:role/:id', requireAdminOrStaff, async (req, res) => {
  const { role, id } = req.params;

  if (role !== 'staff') {
    return res.status(400).json({ error: 'Invalid account role for deletion' });
  }

  const tableName = 'staffs';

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

