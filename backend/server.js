const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { pool } = require('./src/config/db');

const authRoutes = require('./src/routes/authRoutes');
const phimRoutes = require('./src/routes/phimRoutes');
const suatChieuRoutes = require('./src/routes/suatChieuRoutes');
const datVeRoutes = require('./src/routes/datVeRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Đăng ký các tuyến API
app.use('/api/auth', authRoutes);
app.use('/api/phim', phimRoutes);
app.use('/api/suat-chieu', suatChieuRoutes);
app.use('/api', datVeRoutes);

app.get('/', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Alpha Cinema Backend API đang hoạt động!'
  });
});

// Route kiểm tra truy vấn thực tế tới MySQL
app.get('/api/health-db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT NOW() AS serverTime');
    res.json({
      status: 'OK',
      database: process.env.DB_NAME,
      serverTime: rows[0].serverTime
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      message: error.message
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});