const express = require('express');
const router = express.Router();
const datVeController = require('../controllers/datVeController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Tất cả API đặt vé, thanh toán và xem vé cá nhân đều yêu cầu đăng nhập
router.post('/dat-ve', verifyToken, datVeController.taoDonDatVe);
router.post('/thanh-toan/xac-nhan', verifyToken, datVeController.xacNhanThanhToan);
router.get('/ve/cua-toi', verifyToken, datVeController.getVeCuaToi);

module.exports = router;