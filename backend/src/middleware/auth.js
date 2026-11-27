// Checks the "Authorization: Bearer <token>" header and sets req.user
const jwt = require('jsonwebtoken');
const db = require('../db');

// Reads the logged-in user from the header.
// Returns { user } or { status, error }; { user: null } when there is no header.
async function readUser(req) {
  const header = req.headers.authorization;
  if (!header) return { user: null };

  const [type, token] = header.split(' ');
  if (type !== 'Bearer' || !token) return { status: 401, error: 'UNAUTHORIZED' };

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return { status: 401, error: 'UNAUTHORIZED' };
  }

  // Read the user each time, so a suspend or role change works at once (FR-23)
  const [rows] = await db.query('SELECT id, role, suspended_at FROM users WHERE id = ?', [payload.sub]);
  const user = rows[0];
  if (!user) return { status: 401, error: 'UNAUTHORIZED' };
  if (user.suspended_at) return { status: 403, error: 'ACCOUNT_SUSPENDED' };
  return { user: { id: user.id, role: user.role } };
}

// Login needed
async function requireAuth(req, res, next) {
  const { user, status, error } = await readUser(req);
  if (error) return res.status(status).json({ error });
  if (!user) return res.status(401).json({ error: 'UNAUTHORIZED' });
  req.user = user;
  next();
}

// Login optional: public pages that show a bit more to the logged-in user
async function optionalAuth(req, res, next) {
  const { user, status, error } = await readUser(req);
  if (error) return res.status(status).json({ error });
  req.user = user; // null when not logged in
  next();
}

// Use after requireAuth. Lets through only the given roles, e.g. requireRole('seller')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) return res.status(403).json({ error: 'FORBIDDEN' });
    next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole };
