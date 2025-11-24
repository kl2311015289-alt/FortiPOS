// config/db.js
const mysql = require('mysql2/promise');

// ✅ create a connection pool (supports .getConnection)
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',           // your MySQL username
  password: '',           // your MySQL password (empty if using XAMPP default)
  database: 'fortipos_db', // ✅ your actual database name
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = db;
