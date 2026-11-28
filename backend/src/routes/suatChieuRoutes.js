const express = require('express');
const router = express.Router();
const suatChieuController = require('../controllers/suatChieuController');

router.get('/:id/ghe', suatChieuController.getGheBySuatChieu);

module.exports = router;