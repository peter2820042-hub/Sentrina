import db from '../config/db.js';

const getAuthUser = (req) => req.jwtUser || null;

export const requireAdminOrStaff = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || (user.role !== 'admin' && user.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized: Only admin and staff can perform this action' });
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
export const requireHomeowner = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || user.role !== 'homeowner') {
    return res.status(403).json({ error: 'Unauthorized: Only homeowners can perform this action' });
  }
  req.authUser = user;
  next();
};

export const requireHomeownerOrStaff = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || (user.role !== 'homeowner' && user.role !== 'staff')) {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  req.authUser = user;
  next();
};

export const assertHomeownerAccess = async (req, res, lotNumber) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!['admin', 'staff', 'homeowner'].includes(user.role)) {
    return res.status(403).json({ error: 'Forbidden: Unsupported account role' });
  }

  if (user.role === 'homeowner') {
    if (!lotNumber || user.lotNumber !== lotNumber) {
      return res.status(403).json({ error: 'Forbidden: You can only access your own account' });
    }
  }

  req.authUser = user;
  return null;
};

export const assertHomeownerIdAccess = (req, res, homeownerId) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (user.role === 'homeowner' && String(user.id) !== String(homeownerId)) {
    return res.status(403).json({ error: 'Forbidden: You can only access your own account' });
  }

  if (!['admin', 'staff', 'homeowner'].includes(user.role)) {
    return res.status(403).json({ error: 'Forbidden: Unsupported account role' });
  }

  req.authUser = user;
  return null;
};

export const requireAnyAuthenticated = (req, res, next) => {
  const user = getAuthUser(req);
  if (!user || !['admin', 'staff', 'homeowner'].includes(user.role)) {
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
