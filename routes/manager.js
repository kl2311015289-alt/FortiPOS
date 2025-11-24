// routes/manager.js
const express = require('express');
const router = express.Router();
const { auth, authorizeRoles } = require('../middleware/auth');

// ✅ Test route for Manager
router.get('/me', auth, authorizeRoles('manager', 'boss'), (req, res) => {
  res.json({
    message: 'Manager access OK ✅',
    user: req.user
  });
});

module.exports = router;
