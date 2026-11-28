const jwt = require('jsonwebtoken');

// Kiểm tra người dùng đã gửi token hợp lệ chưa
exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Định dạng: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ message: 'Bạn cần đăng nhập để thực hiện thao tác này.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Gắn thông tin { id, hoTen, email, vaiTro } vào req
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
  }
};

// Kiểm tra vai trò có được phép truy cập hay không
exports.requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.vaiTro)) {
      return res.status(403).json({ message: 'Bạn không có quyền truy cập chức năng này.' });
    }
    next();
  };
};

exports.requireAdmin = (req, res, next) => {
  if (!req.user || req.user.vaiTro !== 'Admin') {
    return res.status(403).json({ message: 'Chỉ Quản trị viên (Admin) mới có quyền thực hiện thao tác này.' });
  }
  next();
};