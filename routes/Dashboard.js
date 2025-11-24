// routes/dashboard.js
const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ✅ Dashboard Summary
router.get("/summary", async (req, res) => {
  try {
    const [salesResult] = await db.query("SELECT SUM(total_amount) AS totalSales FROM orders WHERE status = 'PAID'");
    const totalSales = salesResult[0].totalSales || 0;

    const [ordersResult] = await db.query("SELECT COUNT(*) AS totalOrders FROM orders");
    const totalOrders = ordersResult[0].totalOrders || 0;
    const [tablesResult] = await db.query("SELECT COUNT(*) AS occupiedTables FROM shop_tables WHERE status = 'OCCUPIED'");
    const occupiedTables = tablesResult[0].occupiedTables || 0;

    res.json({ totalSales, totalOrders, activeStaff, occupiedTables });
  } catch (error) {
    console.error("❌ Dashboard summary error:", error);
    res.status(500).json({ message: "Server error while fetching dashboard summary" });
  }
});

// ✅ Recent Orders
router.get("/recent-orders", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.id, s.label AS table_label, o.total_amount, o.payment_method, o.status, o.created_at
      FROM orders o
      LEFT JOIN shop_tables s ON o.table_id = s.id
      ORDER BY o.created_at DESC
      LIMIT 5
    `);
    res.json(rows);
  } catch (error) {
    console.error("❌ Recent orders error:", error);
    res.status(500).json({ message: "Error fetching recent orders" });
  }
});

// ✅ Table Status
router.get('/tables-status', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, label, status
      FROM shop_tables
      ORDER BY id ASC
    `);
    res.json(rows);
  } catch (error) {
    console.error('❌ Table status error:', error);
    res.status(500).json({ message: 'Error fetching table status' });
  }
});

// ✅ Top Selling Products (based on quantity sold)
router.get("/top-products", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.name, SUM(oi.qty) AS qty
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      GROUP BY p.id
      ORDER BY qty DESC
      LIMIT 5
    `);
    res.json(rows);
  } catch (error) {
    console.error("❌ Top products error:", error);
    res.status(500).json({ message: "Error fetching top products" });
  }
});


module.exports = router;
