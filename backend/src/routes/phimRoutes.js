const express = require('express');
const router = express.Router();
const phimController = require('../controllers/phimController');
const { verifyToken, requireAdmin } = require('../middlewares/authMiddleware');

// API công khai cho khách hàng & admin
router.get('/the-loai', phimController.getAllTheLoai);
router.get('/', phimController.getAllPhim);
router.get('/:id', phimController.getPhimById);

// API chỉ dành cho Admin
router.post('/', verifyToken, requireAdmin, phimController.createPhim);
router.put('/:id', verifyToken, requireAdmin, phimController.updatePhim);
router.delete('/:id', verifyToken, requireAdmin, phimController.deletePhim);

module.exports = router;