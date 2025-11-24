// routes/tables.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, authorizeRoles } = require('../middleware/auth');

// 🟢 1. View all tables (any role)
router.get('/', auth, authorizeRoles('staff', 'manager', 'boss'), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, label, status FROM shop_tables ORDER BY id');
    res.json(rows);
  } catch (error) {
    console.error('❌ Error fetching tables:', error);
    res.status(500).json({ message: 'Failed to fetch tables' });
  }
});

// 🟡 2. Update table status (manager or boss only)
router.put('/:id/status', auth, authorizeRoles('manager', 'boss'), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // e.g., FREE | OCCUPIED | OVERDUE

  // ✅ Validate input
  if (!['FREE', 'OCCUPIED', 'OVERDUE'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value' });
  }

  try {
    const [result] = await db.query('UPDATE shop_tables SET status=? WHERE id=?', [status, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json({ message: `Table ${id} status updated to ${status}` });
  } catch (error) {
    console.error('❌ Error updating table:', error);
    res.status(500).json({ message: 'Failed to update table' });
  }
});

// 🟢 3. Add new table (boss or manager only)
router.post('/', auth, authorizeRoles('manager', 'boss'), async (req, res) => {
  const { label } = req.body;

  if (!label) {
    return res.status(400).json({ message: 'Table label is required' });
  }

  try {
    // insert into shop_tables
    const [result] = await db.query(
      'INSERT INTO shop_tables (label, status) VALUES (?, ?)',
      [label, 'FREE']
    );

    res.json({
      message: '✅ Table added successfully',
      table: { id: result.insertId, label, status: 'FREE' }
    });
  } catch (error) {
    console.error('❌ Error adding table:', error);
    res.status(500).json({ message: 'Failed to add table' });
  }
});


module.exports = router;
