const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

// 1. Đăng ký tài khoản mới (mặc định vai trò KhachHang)
exports.register = async (req, res) => {
  try {
    const { hoTen, email, matKhau } = req.body;

    if (!hoTen || !email || !matKhau) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
    }

    if (matKhau.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }

    // Kiểm tra email đã tồn tại chưa
    const [existing] = await pool.query('SELECT id FROM TaiKhoan WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email này đã được đăng ký.' });
    }

    // Băm mật khẩu trước khi lưu vào MySQL (NFR02)
    const matKhauBam = await bcrypt.hash(matKhau, 10);

    const [result] = await pool.query(
      'INSERT INTO TaiKhoan (hoTen, email, matKhauBam, vaiTro, trangThai) VALUES (?, ?, ?, ?, ?)',
      [hoTen, email, matKhauBam, 'KhachHang', 'HoatDong']
    );

    res.status(201).json({
      message: 'Đăng ký tài khoản thành công!',
      user: { id: result.insertId, hoTen, email, vaiTro: 'KhachHang' }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi máy chủ: ' + error.message });
  }
};

// 2. Đăng nhập và cấp JWT token
exports.login = async (req, res) => {
  try {
    const { email, matKhau } = req.body;

    if (!email || !matKhau) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu.' });
    }

    const [rows] = await pool.query('SELECT * FROM TaiKhoan WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
    }

    const user = rows[0];

    // Kiểm tra tài khoản có bị khóa không
    if (user.trangThai !== 'HoatDong') {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    // So sánh mật khẩu người dùng nhập với mật khẩu băm trong DB
    const isMatch = await bcrypt.compare(matKhau, user.matKhauBam);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
    }

    // Tạo thẻ thông hành (JWT) có hạn 1 ngày
    const token = jwt.sign(
      { id: user.id, hoTen: user.hoTen, email: user.email, vaiTro: user.vaiTro },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Đăng nhập thành công!',
      token,
      user: {
        id: user.id,
        hoTen: user.hoTen,
        email: user.email,
        vaiTro: user.vaiTro
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi máy chủ: ' + error.message });
  }
};

// 3. Lấy thông tin người dùng hiện tại từ token
exports.getMe = async (req, res) => {
  res.json({ user: req.user });
};