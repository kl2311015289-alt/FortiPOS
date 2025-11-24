// routes/products.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, authorizeRoles } = require('../middleware/auth');

// 🟢 GET all products (both active & inactive)
// Accessible by staff, manager, boss
router.get('/', auth, authorizeRoles('staff', 'manager', 'boss'), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name, price, is_active FROM products ORDER BY name'
    );
    res.json(rows);
  } catch (error) {
    console.error('❌ Failed to fetch products:', error);
    res.status(500).json({ message: 'Failed to fetch products' });
  }
});


// 🟡 POST add a new product (manager/boss only)
router.post('/', auth, authorizeRoles('manager', 'boss'), async (req, res) => {
  const { name, price, is_active = 1 } = req.body;
  if (!name || price == null) {
    return res.status(400).json({ message: 'Name and price are required' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO products (name, price, is_active) VALUES (?, ?, ?)',
      [name, price, is_active]
    );
    res.status(201).json({ message: 'Product added', product_id: result.insertId });
  } catch (error) {
    console.error('❌ Failed to add product:', error);
    res.status(500).json({ message: 'Failed to add product' });
  }
});

// 🟡 PUT update product (manager/boss only)
router.put('/:id', auth, authorizeRoles('manager', 'boss'), async (req, res) => {
  const { id } = req.params;
  const { name, price, is_active } = req.body;

  try {
    const [result] = await db.query(
      'UPDATE products SET name = ?, price = ?, is_active = ? WHERE id = ?',
      [name, price, is_active, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product updated' });
  } catch (error) {
    console.error('❌ Failed to update product:', error);
    res.status(500).json({ message: 'Failed to update product' });
  }
});

// 🟠 DELETE product (manager/boss only)
router.delete('/:id', auth, authorizeRoles('manager', 'boss'), async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted' });
  } catch (error) {
    console.error('❌ Failed to delete product:', error);
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

module.exports = router;
