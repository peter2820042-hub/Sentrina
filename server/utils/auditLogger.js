// ==============================================================================
// SENTRINA AUDIT LOGGER UTILITY
// Centralized, safe, non-blocking asynchronous audit logging for PostgreSQL
// ==============================================================================

import pool from '../config/db.js';

/**
 * Log a system activity or transaction to the audit_logs table.
 * Wrapped in a safe try-catch so that logging issues never disrupt primary routes.
 * 
 * @param {Object} params
 * @param {number|null} [params.userId] - User ID initiating the action
 * @param {string} params.userName - Full name or username of actor
 * @param {string} params.userRole - admin | staff | homeowner | system
 * @param {string} params.action - Action verb (e.g. 'Cash Payment Verified', 'GCash Webhook Processed')
 * @param {string} params.module - 'Payments' | 'Billing' | 'Violations' | 'Accounts'
 * @param {string} [params.status='success'] - 'success' | 'failed' | 'pending'
 * @param {string} params.description - Narrative description of the event
 * @param {string} [params.ipAddress='127.0.0.1'] - Client or proxy IP address
 * @param {string|null} [params.profileImage=null] - Avatar URL if available
 * @returns {Promise<Object|null>} Inserted log or null on error
 */
export async function logAudit({
  userId = null,
  userName = 'System',
  userRole = 'system',
  action = 'General Action',
  module = 'General',
  status = 'success',
  description = '',
  ipAddress = '127.0.0.1',
  profileImage = null
}) {
  try {
    const query = `
      INSERT INTO audit_logs (
        user_id,
        user_name,
        user_role,
        action,
        module,
        status,
        description,
        ip_address,
        profile_image,
        timestamp,
        created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
      RETURNING id, created_at;
    `;

    const values = [
      userId || null,
      userName || 'System',
      userRole || 'system',
      action,
      module,
      status || 'success',
      description || '',
      ipAddress || '127.0.0.1',
      profileImage || null
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  } catch (error) {
    // Non-blocking: write error to console, never re-throw to disrupt business logic
    console.error('[AUDIT_LOGGER_ERROR]: Failed to write audit log:', error.message);
    return null;
  }
}

export default logAudit;

