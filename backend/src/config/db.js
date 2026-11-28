const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'alpha_cinema',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+07:00'
});

// Hàm kiểm tra kết nối khi khởi chạy server
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(' Kết nối MySQL thành công tới database:', process.env.DB_NAME);
    connection.release();
  } catch (error) {
    console.error(' Lỗi kết nối MySQL:', error.message);
  }
}

module.exports = { pool, testConnection };