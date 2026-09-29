import db from '../config/db.js';

const getAuthUser = (req) => req.jwtUser || null;

export const requireAdminStaffOrGuard = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || (user.role !== 'admin' && user.role !== 'staff' && user.role !== 'guard')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin, staff, and guard can perform this action' });
  }
  req.authUser = user;
  next();
};

export const requireAdmin = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Unauthorized: Only admin can perform this action' });
  }
  req.authUser = user;
  next();
};

export const requireGuard = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || user.role !== 'guard') {
    return res.status(403).json({ error: 'Unauthorized: Only guards can perform this action' });
  }
  req.authUser = user;
  next();
};

export const requireAdminOrGuard = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || (user.role !== 'admin' && user.role !== 'guard')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and guard can perform this action' });
  }
  req.authUser = user;
  next();
};

export const requireHomeowner = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || user.role !== 'homeowner') {
    return res.status(403).json({ error: 'Unauthorized: Only homeowners can perform this action' });
  }
  req.authUser = user;
  next();
};

export const requireAnyAuthenticated = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || !['admin', 'staff', 'guard', 'homeowner'].includes(user.role)) {
    return res.status(401).json({ error: 'Unauthorized: Authentication required' });
  }
  req.authUser = user;
  next();
};

export const resolveHomeownerId = async (lotNumber) => {
  if (!lotNumber) return null;
  const r = await db.query('SELECT id FROM homeowners WHERE lot_number = $1 LIMIT 1', [lotNumber]);
  return r.rows[0] || null;
};
