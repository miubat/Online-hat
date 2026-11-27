// Checks the "Authorization: Bearer <token>" header and sets req.user
const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: 'UNAUTHORIZED' });
  }
}

// Use after requireAuth. Lets through only the given roles, e.g. requireRole('seller')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) return res.status(403).json({ error: 'FORBIDDEN' });
    next();
  };
}

module.exports = { requireAuth, requireRole };
