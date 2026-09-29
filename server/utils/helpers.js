import db from '../config/db.js';

/**
 * Resolve a homeowner by lot_number + block.
 * Returns the row (with `id`) or null if not found.
 * @param {string} lotNumber
 * @param {string|null} block
 * @param {string} [status] - optional status filter (e.g. 'active')
 */
export async function getHomeownerByLotBlock(lotNumber, block, status, homeownerId) {
  if (homeownerId) {
    const r = await db.query('SELECT id, lot_number, block, full_name, username FROM homeowners WHERE id = $1 LIMIT 1', [homeownerId]);
    return r.rows[0] || null;
  }
  if (status && block) {
    const r = await db.query(
      'SELECT id, lot_number, block, full_name, username FROM homeowners WHERE lot_number = $1 AND block = $2 AND status = $3',
      [lotNumber, block, status]
    );
    return r.rows[0] || null;
  }
  if (block) {
    const r = await db.query(
      'SELECT id, lot_number, block, full_name, username FROM homeowners WHERE lot_number = $1 AND block = $2',
      [lotNumber, block]
    );
    return r.rows[0] || null;
  }
  const r = await db.query(
    'SELECT id, lot_number, block, full_name, username FROM homeowners WHERE lot_number = $1 LIMIT 1',
    [lotNumber]
  );
  return r.rows[0] || null;
}

/**
 * Insert an audit log entry. All params optional except the descriptive ones.
 * @param {object} p
 * @param {string} p.userName
 * @param {string} p.userRole
 * @param {string} p.action
 * @param {string} p.module
 * @param {string} p.description
 * @param {string} [p.ipAddress]
 * @param {string} [p.profileImage]
 * @param {string} [p.status]
 */
export async function logAudit({
  userName,
  userRole,
  action,
  module,
  description,
  ipAddress = 'unknown',
  profileImage = null,
  status = 'success',
}) {
  await db.query(
    `INSERT INTO audit_logs (user_name, user_role, action, module, description, ip_address, profile_image, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [userName, userRole, action, module, description, ipAddress, profileImage, status]
  );
}
