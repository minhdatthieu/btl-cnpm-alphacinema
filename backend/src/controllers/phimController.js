const { pool } = require('../config/db');

// 1. Lấy danh sách toàn bộ thể loại (để đổ vào ô chọn khi thêm/sửa phim)
exports.getAllTheLoai = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM TheLoai ORDER BY id ASC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy danh sách thể loại: ' + error.message });
  }
};

// 2. Lấy danh sách phim (kèm tên thể loại và danh sách ID thể loại)
exports.getAllPhim = async (req, res) => {
  try {
    const { trangThai, tuKhoa } = req.query;

    let sql = `
      SELECT 
        p.*,
        GROUP_CONCAT(tl.ten SEPARATOR ', ') AS theLoai,
        GROUP_CONCAT(tl.id) AS theLoaiIds
      FROM Phim p
      LEFT JOIN PhimTheLoai ptl ON p.id = ptl.phimId
      LEFT JOIN TheLoai tl ON ptl.theLoaiId = tl.id
      WHERE 1 = 1
    `;
    const params = [];

    if (trangThai) {
      sql += ' AND p.trangThai = ?';
      params.push(trangThai);
    }

    if (tuKhoa) {
      sql += ' AND p.ten LIKE ?';
      params.push(`%${tuKhoa}%`);
    }

    sql += ' GROUP BY p.id ORDER BY p.id DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy danh sách phim: ' + error.message });
  }
};

// 3. Lấy chi tiết 1 phim kèm danh sách suất chiếu
exports.getPhimById = async (req, res) => {
  try {
    const phimId = req.params.id;

    const [phimRows] = await pool.query(
      `
      SELECT 
        p.*,
        GROUP_CONCAT(tl.ten SEPARATOR ', ') AS theLoai
      FROM Phim p
      LEFT JOIN PhimTheLoai ptl ON p.id = ptl.phimId
      LEFT JOIN TheLoai tl ON ptl.theLoaiId = tl.id
      WHERE p.id = ?
      GROUP BY p.id
      `,
      [phimId]
    );

    if (phimRows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy phim.' });
    }

    const [suatRows] = await pool.query(
      `
      SELECT 
        sc.*,
        ph.ten AS tenPhong,
        ph.loaiPhong,
        (sc.batDau > NOW()) AS conHieuLuc
      FROM SuatChieu sc
      JOIN Phong ph ON sc.phongId = ph.id
      WHERE sc.phimId = ?
      ORDER BY sc.batDau ASC
      `,
      [phimId]
    );

    res.json({
      phim: phimRows[0],
      suatChieu: suatRows
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy chi tiết phim: ' + error.message });
  }
};

// 4. Thêm phim mới & gắn thể loại (Admin - FR14)
exports.createPhim = async (req, res) => {
  const {
    ten,
    thoiLuong,
    daoDien,
    dienVien,
    ngonNgu,
    gioiHanTuoi,
    ngayKhoiChieu,
    moTa,
    trangThai,
    theLoaiIds
  } = req.body;

  if (!ten || !thoiLuong || Number(thoiLuong) <= 0) {
    return res.status(400).json({ message: 'Tên phim là bắt buộc và thời lượng phải lớn hơn 0 phút.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO Phim (ten, thoiLuong, daoDien, dienVien, ngonNgu, gioiHanTuoi, ngayKhoiChieu, moTa, trangThai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ten.trim(),
        Number(thoiLuong),
        daoDien || null,
        dienVien || null,
        ngonNgu || 'Tiếng Việt',
        gioiHanTuoi || 'P',
        ngayKhoiChieu || null,
        moTa || null,
        trangThai || 'DangChieu'
      ]
    );

    const phimId = result.insertId;

    // Gắn các thể loại đã chọn vào bảng trung gian PhimTheLoai
    if (Array.isArray(theLoaiIds) && theLoaiIds.length > 0) {
      for (const tlId of theLoaiIds) {
        await conn.query(
          'INSERT INTO PhimTheLoai (phimId, theLoaiId) VALUES (?, ?)',
          [phimId, tlId]
        );
      }
    }

    await conn.commit();
    res.status(201).json({ message: 'Thêm phim mới thành công!', id: phimId });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ message: 'Lỗi thêm phim: ' + error.message });
  } finally {
    conn.release();
  }
};

// 5. Cập nhật thông tin phim & thể loại (Admin - FR14)
exports.updatePhim = async (req, res) => {
  const phimId = req.params.id;
  const {
    ten,
    thoiLuong,
    daoDien,
    dienVien,
    ngonNgu,
    gioiHanTuoi,
    ngayKhoiChieu,
    moTa,
    trangThai,
    theLoaiIds
  } = req.body;

  if (!ten || !thoiLuong || Number(thoiLuong) <= 0) {
    return res.status(400).json({ message: 'Tên phim là bắt buộc và thời lượng phải lớn hơn 0 phút.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `UPDATE Phim
       SET ten = ?, thoiLuong = ?, daoDien = ?, dienVien = ?, ngonNgu = ?,
           gioiHanTuoi = ?, ngayKhoiChieu = ?, moTa = ?, trangThai = ?
       WHERE id = ?`,
      [
        ten.trim(),
        Number(thoiLuong),
        daoDien || null,
        dienVien || null,
        ngonNgu || 'Tiếng Việt',
        gioiHanTuoi || 'P',
        ngayKhoiChieu || null,
        moTa || null,
        trangThai || 'DangChieu',
        phimId
      ]
    );

    // Cập nhật lại danh sách thể loại của phim
    await conn.query('DELETE FROM PhimTheLoai WHERE phimId = ?', [phimId]);
    if (Array.isArray(theLoaiIds) && theLoaiIds.length > 0) {
      for (const tlId of theLoaiIds) {
        await conn.query(
          'INSERT INTO PhimTheLoai (phimId, theLoaiId) VALUES (?, ?)',
          [phimId, tlId]
        );
      }
    }

    await conn.commit();
    res.json({ message: 'Cập nhật phim thành công!' });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ message: 'Lỗi cập nhật phim: ' + error.message });
  } finally {
    conn.release();
  }
};

// 6. Xóa phim hoặc chuyển sang Ngừng chiếu nếu đã có suất chiếu liên quan (FR14)
exports.deletePhim = async (req, res) => {
  try {
    const phimId = req.params.id;

    // Kiểm tra phim đã có suất chiếu nào chưa
    const [suatRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM SuatChieu WHERE phimId = ?',
      [phimId]
    );

    if (suatRows[0].total > 0) {
      await pool.query("UPDATE Phim SET trangThai = 'NgungChieu' WHERE id = ?", [phimId]);
      return res.json({
        message: 'Phim đã có lịch chiếu liên quan nên hệ thống đã chuyển sang trạng thái "Ngừng chiếu" thay vì xóa cứng.'
      });
    }

    await pool.query('DELETE FROM PhimTheLoai WHERE phimId = ?', [phimId]);
    await pool.query('DELETE FROM Phim WHERE id = ?', [phimId]);
    res.json({ message: 'Đã xóa phim thành công!' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi xóa phim: ' + error.message });
  }
};