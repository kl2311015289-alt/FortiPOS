// routes/orders.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, authorizeRoles } = require('../middleware/auth');

// ================= CREATE ORDER =================
router.post('/', auth, authorizeRoles('staff','manager','boss'), async (req, res) => {
  const { table_id = null, items = [] } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Items required' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [orderResult] = await conn.query(
      'INSERT INTO orders (table_id, created_by, status, total_amount) VALUES (?, ?, "OPEN", 0)',
      [table_id, req.user.id]
    );
    const orderId = orderResult.insertId;

    const ids = items.map(i => i.product_id);
    const placeholders = ids.map(() => '?').join(',');
    const [rows] = await conn.query(
      `SELECT id, price FROM products WHERE id IN (${placeholders}) AND is_active=1`,
      ids
    );
    const priceMap = new Map(rows.map(r => [r.id, r.price]));

    let total = 0;
    for (const it of items) {
      const price = priceMap.get(it.product_id);
      if (!price) throw new Error(`Invalid product ${it.product_id}`);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, qty, unit_price) VALUES (?,?,?,?)',
        [orderId, it.product_id, it.qty, price]
      );
      total += Number(price) * Number(it.qty);
    }

    await conn.query('UPDATE orders SET total_amount=? WHERE id=?', [total, orderId]);
    if (table_id) await conn.query('UPDATE shop_tables SET status="OCCUPIED" WHERE id=?', [table_id]);

    await conn.commit();
    res.status(201).json({ message: 'Order created', order_id: orderId, total_amount: total });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    res.status(500).json({ message: 'Failed to create order' });
  } finally {
    conn.release();
  }
});

// ================= FETCH ALL ORDERS =================
router.get('/', auth, authorizeRoles('staff','manager','boss'), async (req, res) => {
  try {
    const isMgr = ['manager','boss'].includes(req.user.role);
    const params = [];
    let sql = `
      SELECT o.id, o.status, o.total_amount, o.created_at,
             u.full_name AS created_by, t.label AS table_label, o.table_id
      FROM orders o
      JOIN users u ON o.created_by = u.id
      LEFT JOIN shop_tables t ON o.table_id = t.id
    `;
    if (!isMgr) {
      sql += ' WHERE o.created_by = ?';
      params.push(req.user.id);
    }
    sql += ' ORDER BY o.id DESC LIMIT 100';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// ================= FETCH SINGLE ORDER =================
router.get('/:id', auth, authorizeRoles('staff','manager','boss'), async (req, res) => {
  const { id } = req.params;
  try {
    const [[order]] = await db.query(
      `SELECT o.*, u.full_name AS created_by_name, t.label AS table_label
       FROM orders o
       JOIN users u ON o.created_by = u.id
       LEFT JOIN shop_tables t ON o.table_id = t.id
       WHERE o.id = ?`, [id]
    );
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const [items] = await db.query(
      `SELECT oi.id AS order_item_id, p.id AS product_id, p.name, oi.qty, oi.unit_price, (oi.qty*oi.unit_price) AS line_total
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`, [id]
    );

    res.json({ order, items });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to fetch order' });
  }
});

// ================= UPDATE ORDER =================
router.put('/:id', auth, authorizeRoles('staff','manager','boss'), async (req, res) => {
  const { id } = req.params;
  const { table_id = null, items = [] } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Items required' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    if (table_id) {
      await conn.query('UPDATE orders SET table_id=? WHERE id=?', [table_id, id]);
    }

    await conn.query('DELETE FROM order_items WHERE order_id=?', [id]);

    const ids = items.map(i => i.product_id);
    const placeholders = ids.map(() => '?').join(',');
    const [rows] = await conn.query(
      `SELECT id, price FROM products WHERE id IN (${placeholders}) AND is_active=1`,
      ids
    );
    const priceMap = new Map(rows.map(r => [r.id, r.price]));

    let total = 0;
    for (const it of items) {
      const price = priceMap.get(it.product_id);
      if (!price) throw new Error(`Invalid product ${it.product_id}`);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, qty, unit_price) VALUES (?,?,?,?)',
        [id, it.product_id, it.qty, price]
      );
      total += Number(price) * Number(it.qty);
    }

    await conn.query('UPDATE orders SET total_amount=? WHERE id=?', [total, id]);
    if (table_id) await conn.query('UPDATE shop_tables SET status="OCCUPIED" WHERE id=?', [table_id]);

    await conn.commit();
    res.json({ message: 'Order updated', total_amount: total });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    res.status(500).json({ message: 'Failed to update order' });
  } finally {
    conn.release();
  }
});

// ================= CANCEL ORDER =================
router.put('/:id/status', auth, authorizeRoles('staff','manager','boss'), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!['OPEN','PAID','CANCELLED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  try {
    await db.query('UPDATE orders SET status=? WHERE id=?', [status, id]);
    if (status === 'CANCELLED') {
      // Free table
      await db.query('UPDATE shop_tables SET status="FREE" WHERE id=(SELECT table_id FROM orders WHERE id=?)', [id]);
    }
    res.json({ message: `Order ${status.toLowerCase()}` });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to update status' });
  }
});

// ================= MARK ORDER AS PAID =================
router.put('/:id/mark-paid', auth, async (req, res) => {
  const { id } = req.params;
  const { payment_method } = req.body; // e.g., Cash, Card, Online

  if (!payment_method) return res.status(400).json({ message: 'Payment method required' });

  try {
    await db.query(
      "UPDATE orders SET status='PAID', payment_method=? WHERE id=?",
      [payment_method, id]
    );
    await db.query(
      'UPDATE shop_tables SET status="FREE" WHERE id=(SELECT table_id FROM orders WHERE id=?)',
      [id]
    );
    res.json({ message: 'Order marked as paid and table freed' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to mark order as paid' });
  }
});


// ================= DELETE ORDER (optional hard delete) =================
router.delete('/:id', auth, authorizeRoles('manager','boss'), async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM orders WHERE id=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Order not found' });
    res.json({ message: 'Order deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to delete order' });
  }
});

module.exports = router;
