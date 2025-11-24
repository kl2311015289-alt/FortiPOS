// middleware/auth.js
const jwt = require('jsonwebtoken');

// 🔒 Verify JWT token
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Missing token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_dev_secret');
    req.user = decoded; // e.g. { id, username, role }
    next();
  } catch (error) {
    console.error('JWT verify failed:', error.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// 🧑‍💼 Role guard middleware
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    next();
  };
}

module.exports = { auth, authorizeRoles };
