// Checks the "Authorization: Bearer <token>" header and sets req.user
const jwt = require('jsonwebtoken');
const db = require('../db');

async function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }

  // Read the user each time, so a suspend or role change works at once (FR-23)
  const [rows] = await db.query('SELECT id, role, suspended_at FROM users WHERE id = ?', [payload.sub]);
  const user = rows[0];
  if (!user) return res.status(401).json({ error: 'UNAUTHORIZED' });
  if (user.suspended_at) return res.status(403).json({ error: 'ACCOUNT_SUSPENDED' });

  req.user = { id: user.id, role: user.role };
  next();
}

// Use after requireAuth. Lets through only the given roles, e.g. requireRole('seller')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) return res.status(403).json({ error: 'FORBIDDEN' });
    next();
  };
}

module.exports = { requireAuth, requireRole };
