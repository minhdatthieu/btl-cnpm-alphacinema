const { pool } = require('../config/db');

// Lấy thông tin suất chiếu và toàn bộ sơ đồ ghế (Trống / Đang giữ / Đã đặt)
exports.getGheBySuatChieu = async (req, res) => {
  try {
    const suatId = req.params.id;

    // 1. Lấy thông tin suất chiếu, phim và phòng
    const [suatRows] = await pool.query(
      `
      SELECT 
        sc.*,
        p.ten AS tenPhong,
        p.loaiPhong,
        ph.ten AS tenPhim,
        (sc.batDau > NOW()) AS conHieuLuc
      FROM SuatChieu sc
      JOIN Phong p ON sc.phongId = p.id
      JOIN Phim ph ON sc.phimId = ph.id
      WHERE sc.id = ?
      `,
      [suatId]
    );

    if (suatRows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy suất chiếu.' });
    }

    const suatChieu = suatRows[0];

    // 2. Tự động nhả các ghế giữ tạm quá 5 phút của suất này (BR05)
    await pool.query(
      `
      UPDATE GheSuat
      SET trangThai = 'Trong', donId = NULL, hetHan = NULL
      WHERE suatId = ? AND trangThai = 'DangGiu' AND hetHan <= NOW()
      `,
      [suatId]
    );

    // 3. Lấy sơ đồ ghế của phòng ghép với trạng thái trong GheSuat của đúng suất chiếu này
    const [gheRows] = await pool.query(
      `
      SELECT 
        g.id,
        g.ten,
        g.hang,
        g.cot,
        lg.ten AS loaiGhe,
        lg.phuThu,
        COALESCE(gs.trangThai, 'Trong') AS trangThai
      FROM Ghe g
      JOIN LoaiGhe lg ON g.loaiGheId = lg.id
      LEFT JOIN GheSuat gs ON gs.gheId = g.id AND gs.suatId = ?
      WHERE g.phongId = ?
      ORDER BY g.hang ASC, g.cot ASC
      `,
      [suatId, suatChieu.phongId]
    );

    res.json({
      suatChieu,
      danhSachGhe: gheRows
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy sơ đồ ghế: ' + error.message });
  }
};