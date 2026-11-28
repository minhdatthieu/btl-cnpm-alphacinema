const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { pool, testConnection } = require('./src/config/db');

const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require('./src/routes/authRoutes');

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);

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
app.listen(PORT, async () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
  await testConnection();
});