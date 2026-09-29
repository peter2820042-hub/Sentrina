// ============ PASSWORD RESET ROUTES ============
import express from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from '../config/db.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

const generatePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let pwd = ''
  for (let i = 0; i < 8; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)]
  }
  return pwd
};

// ============ REQUEST PASSWORD RESET ==========
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    let user = null;
    let role = null;
    let userId = null;
    let username = null;

    const tables = [
      { name: 'admins', role: 'admin', idCol: 'id', emailCol: 'email', usernameCol: 'username' },
      { name: 'staffs', role: 'staff', idCol: 'id', emailCol: 'email', usernameCol: 'username' },
      { name: 'guards', role: 'guard', idCol: 'id', emailCol: 'email', usernameCol: 'username' },
      { name: 'homeowners', role: 'homeowner', idCol: 'id', emailCol: 'email', usernameCol: 'username' }
    ];

    for (const table of tables) {
      const result = await pool.query(
        `SELECT ${table.idCol}, ${table.emailCol}, ${table.usernameCol} FROM ${table.name} WHERE ${table.emailCol} = $1`,
        [email]
      );
      if (result.rows.length > 0) {
        user = result.rows[0];
        role = table.role;
        userId = user.id;
        username = user.username;
        break;
      }
    }

    if (!user) {
      return res.json({
        success: true,
        message: 'If an account with that email exists, we have sent a password reset link.'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await pool.query(
      `INSERT INTO password_reset_tokens (user_id, user_role, token, expires_at) VALUES ($1, $2, $3, $4)`,
      [userId, role, resetToken, expiresAt]
    );

    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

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
         subject: 'Reset Your Password - Sentrina',
         html: `
           <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
             <h2 style="color: #16a34a;">Password Reset Request</h2>
             <p>Hello ${username || 'User'},</p>
             <p>We received a request to reset your password for your Sentrina account. Click the button below to reset it:</p>
             <div style="text-align: center; margin: 30px 0;">
               <a href="${resetLink}" style="background-color: #16a34a; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
             </div>
             <p>Or copy and paste this link into your browser:</p>
             <p style="word-break: break-all; color: #666;">${resetLink}</p>
             <p style="color: #666; font-size: 14px;">This link will expire in 1 hour. If you did not request this, please ignore this email.</p>
             <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;" />
             <p style="color: #999; font-size: 12px;">Sentrina Management System</p>
           </div>
         `,
       };

      await transporter.sendMail(mailOptions);

    } catch (emailError) {
      console.error('Email sending error:', emailError);
    }

    res.json({
      success: true,
      message: 'If an account with that email exists, we have sent a password reset link.'
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ============ RESET PASSWORD ==========
router.post('/reset-password', async (req, res) => {
  const { token } = req.body;

  try {
    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const tokenResult = await pool.query(
      `SELECT * FROM password_reset_tokens WHERE token = $1 AND used = FALSE AND expires_at > NOW()`,
      [token]
    );

    if (tokenResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset link' });
    }

    const resetRecord = tokenResult.rows[0];
    const newPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    if (resetRecord.user_role === 'admin') {
      await pool.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hashedPassword, resetRecord.user_id]);
    } else if (resetRecord.user_role === 'staff') {
      await pool.query('UPDATE staffs SET password_hash = $1 WHERE id = $2', [hashedPassword, resetRecord.user_id]);
    } else if (resetRecord.user_role === 'guard') {
      await pool.query('UPDATE guards SET password_hash = $1 WHERE id = $2', [hashedPassword, resetRecord.user_id]);
    } else if (resetRecord.user_role === 'homeowner') {
      await pool.query('UPDATE homeowners SET password_hash = $1 WHERE id = $2', [hashedPassword, resetRecord.user_id]);
    }

    await pool.query(
      `UPDATE password_reset_tokens SET used = TRUE WHERE id = $1`,
      [resetRecord.id]
    );

    const userResult = await pool.query(
      `SELECT username, email FROM ${resetRecord.user_role === 'admin' ? 'admins' : resetRecord.user_role === 'staff' ? 'staffs' : resetRecord.user_role === 'guard' ? 'guards' : 'homeowners'} WHERE id = $1`,
      [resetRecord.user_id]
    );

    if (userResult.rows.length > 0 && userResult.rows[0].email) {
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
           to: userResult.rows[0].email,
           subject: 'Your New Password - Sentrina',
           html: `
             <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
               <h2 style="color: #16a34a;">Password Reset Successful</h2>
               <p>Hello ${userResult.rows[0].full_name || 'User'},</p>
               <p>Your password has been reset. Below are your new login credentials:</p>
               <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 20px; border-radius: 8px; margin: 20px 0;">
                 <p style="margin: 8px 0;"><strong>Username:</strong> ${userResult.rows[0].username}</p>
                 <p style="margin: 8px 0;"><strong>New Password:</strong> ${newPassword}</p>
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

    res.json({ success: true, message: 'Password has been reset successfully. A new password has been sent to your email.' });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

export default router;
