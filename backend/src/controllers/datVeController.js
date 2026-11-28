const { pool } = require('../config/db');

// 1. Tạo đơn đặt vé & tạm giữ ghế trong 5 phút (Transaction chống trùng ghế)
exports.taoDonDatVe = async (req, res) => {
  const khachId = req.user.id;
  const { suatId, gheIds } = req.body;

  if (!suatId || !Array.isArray(gheIds) || gheIds.length === 0) {
    return res.status(400).json({ message: 'Vui lòng chọn suất chiếu và ít nhất 1 ghế (BR03).' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Kiểm tra suất chiếu tồn tại và chưa bắt đầu chiếu (BR01, BR10)
    const [suatRows] = await conn.query(
      'SELECT id, phimId, phongId, batDau, giaCoBan FROM SuatChieu WHERE id = ?',
      [suatId]
    );
    if (suatRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Suất chiếu không tồn tại.' });
    }

    const suat = suatRows[0];
    if (new Date(suat.batDau) <= new Date()) {
      await conn.rollback();
      return res.status(400).json({ message: 'Suất chiếu đã qua giờ bắt đầu, không thể đặt vé.' });
    }

    // Nhả các ghế giữ tạm quá 5 phút của suất này trước khi kiểm tra (BR05)
    await conn.query(
      `UPDATE GheSuat
       SET trangThai = 'Trong', donId = NULL, hetHan = NULL
       WHERE suatId = ? AND trangThai = 'DangGiu' AND hetHan <= NOW()`,
      [suatId]
    );

    // Khóa bản ghi ghế cần đặt bằng FOR UPDATE để tránh 2 người đặt cùng lúc
    const [gheRows] = await conn.query(
      `SELECT 
         g.id, g.ten, g.phongId,
         lg.ten AS loaiGhe, lg.phuThu,
         gs.trangThai AS trangThaiHienTai
       FROM Ghe g
       JOIN LoaiGhe lg ON g.loaiGheId = lg.id
       LEFT JOIN GheSuat gs ON gs.gheId = g.id AND gs.suatId = ?
       WHERE g.id IN (?)
       FOR UPDATE`,
      [suatId, gheIds]
    );

    if (gheRows.length !== gheIds.length) {
      await conn.rollback();
      return res.status(400).json({ message: 'Danh sách ghế gửi lên không hợp lệ.' });
    }

    // Kiểm tra từng ghế có thuộc đúng phòng và còn trống không (BR02, BR04)
    let tongTien = 0;
    const chiTietGhe = [];

    for (const ghe of gheRows) {
      if (ghe.phongId !== suat.phongId) {
        await conn.rollback();
        return res.status(400).json({ message: `Ghế ${ghe.ten} không thuộc phòng chiếu của suất này.` });
      }
      if (ghe.trangThaiHienTai === 'DaDat' || ghe.trangThaiHienTai === 'DangGiu') {
        await conn.rollback();
        return res.status(400).json({
          message: `Ghế ${ghe.ten} đã có người đặt hoặc đang được giữ, vui lòng chọn ghế khác!`
        });
      }

      const giaChot = Number(suat.giaCoBan) + Number(ghe.phuThu);
      tongTien += giaChot;
      chiTietGhe.push({
        gheId: ghe.id,
        tenGhe: ghe.ten,
        loaiGhe: ghe.loaiGhe,
        giaChot
      });
    }

// Tạo đơn đặt vé ở trạng thái ChoThanhToan (kèm thời hạn giữ ghế 5 phút)
    const [donRes] = await conn.query(
      `INSERT INTO DonDatVe (khachId, suatId, tongTien, hetHan, trangThai)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE), 'ChoThanhToan')`,
      [khachId, suatId, tongTien]
    );
    const donId = donRes.insertId;

    // Ghi nhận tạm giữ ghế 5 phút vào bảng GheSuat
    for (const item of chiTietGhe) {
      await conn.query(
        `INSERT INTO GheSuat (suatId, gheId, donId, trangThai, hetHan, giaChot)
         VALUES (?, ?, ?, 'DangGiu', DATE_ADD(NOW(), INTERVAL 5 MINUTE), ?)
         ON DUPLICATE KEY UPDATE
           donId = VALUES(donId),
           trangThai = 'DangGiu',
           hetHan = DATE_ADD(NOW(), INTERVAL 5 MINUTE),
           giaChot = VALUES(giaChot)`,
        [suatId, item.gheId, donId, item.giaChot]
      );
    }

    await conn.commit();

    res.status(201).json({
      message: 'Đã giữ ghế tạm thời trong 5 phút.',
      donId,
      suatId,
      tongTien,
      thoiGianGiuGiay: 300,
      danhSachGhe: chiTietGhe
    });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ message: 'Lỗi tạo đơn đặt vé: ' + error.message });
  } finally {
    conn.release();
  }
};

// 2. Xác nhận thanh toán & Sinh vé điện tử QR (BR07, BR08)
exports.xacNhanThanhToan = async (req, res) => {
  const khachId = req.user.id;
  const { donId, phuongThuc = 'VNPay', thanhCong = true } = req.body;

  if (!donId) {
    return res.status(400).json({ message: 'Thiếu mã đơn đặt vé (donId).' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Khóa đơn hàng để tránh xử lý trùng nếu bấm thanh toán 2 lần liên tiếp
    const [donRows] = await conn.query(
      'SELECT * FROM DonDatVe WHERE id = ? AND khachId = ? FOR UPDATE',
      [donId, khachId]
    );

    if (donRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Không tìm thấy đơn đặt vé của bạn.' });
    }

    const don = donRows[0];

    // Nếu đơn đã thanh toán thành công trước đó -> trả về luôn, không sinh vé trùng
    if (don.trangThai === 'ThanhCong') {
      await conn.commit();
      return res.json({ message: 'Đơn hàng này đã được thanh toán trước đó.', donId });
    }

    // Kiểm tra các ghế đang giữ của đơn có còn trong hạn 5 phút không
    const [gheGiuRows] = await conn.query(
      `SELECT gs.*, g.ten AS tenGhe, (gs.hetHan <= NOW()) AS daHetHan
       FROM GheSuat gs
       JOIN Ghe g ON gs.gheId = g.id
       WHERE gs.donId = ? FOR UPDATE`,
      [donId]
    );

    const coGheHetHan = gheGiuRows.length === 0 || gheGiuRows.some((g) => g.daHetHan === 1);

    if (coGheHetHan || don.trangThai !== 'ChoThanhToan') {
      await conn.query("UPDATE DonDatVe SET trangThai = 'HetHan' WHERE id = ?", [donId]);
      await conn.query(
        "UPDATE GheSuat SET trangThai = 'Trong', donId = NULL, hetHan = NULL WHERE donId = ?",
        [donId]
      );
      await conn.commit();
      return res.status(400).json({ message: 'Đơn đã hết hạn giữ ghế 5 phút, vui lòng đặt lại!' });
    }

    const maGiaoDich = `GD-${donId}-${Date.now()}`;

    // Trường hợp cổng thanh toán báo thất bại -> giải phóng ghế ngay
    if (!thanhCong) {
      await conn.query(
        `INSERT INTO ThanhToan (donId, phuongThuc, maGiaoDich, soTien, trangThai)
         VALUES (?, ?, ?, ?, 'ThatBai')`,
        [donId, phuongThuc, maGiaoDich, don.tongTien]
      );
      await conn.query("UPDATE DonDatVe SET trangThai = 'ThatBai' WHERE id = ?", [donId]);
      await conn.query(
        "UPDATE GheSuat SET trangThai = 'Trong', donId = NULL, hetHan = NULL WHERE donId = ?",
        [donId]
      );
      await conn.commit();
      return res.status(400).json({ message: 'Thanh toán thất bại, ghế đã được giải phóng.' });
    }

    // Thanh toán thành công:
    // Bước A: Lưu giao dịch vào bảng ThanhToan
    await conn.query(
      `INSERT INTO ThanhToan (donId, phuongThuc, maGiaoDich, soTien, trangThai)
       VALUES (?, ?, ?, ?, 'ThanhCong')`,
      [donId, phuongThuc, maGiaoDich, don.tongTien]
    );

    // Bước B: Cập nhật DonDatVe thành ThanhCong
    await conn.query("UPDATE DonDatVe SET trangThai = 'ThanhCong' WHERE id = ?", [donId]);

    // Bước C: Chuyển toàn bộ ghế của đơn sang DaDat (khóa vĩnh viễn trong suất này)
    await conn.query(
      "UPDATE GheSuat SET trangThai = 'DaDat', hetHan = NULL WHERE donId = ?",
      [donId]
    );

    // Bước D: Phát hành 1 vé điện tử có mã QR duy nhất cho từng ghế (BR08)
    const danhSachVe = [];
    for (const g of gheGiuRows) {
      const maQR = `ALPHA|DON:${donId}|SUAT:${g.suatId}|GHE:${g.gheId}|${Date.now()}`;
      const [veRes] = await conn.query(
        `INSERT INTO Ve (suatId, gheId, maQR, trangThai)
         VALUES (?, ?, ?, 'ChuaDung')`,
        [g.suatId, g.gheId, maQR]
      );
      danhSachVe.push({
        id: veRes.insertId,
        tenGhe: g.tenGhe,
        giaVe: g.giaChot,
        maQR,
        trangThai: 'ChuaDung'
      });
    }

    await conn.commit();

    res.json({
      message: 'Thanh toán thành công và đã phát hành vé điện tử!',
      donId,
      maGiaoDich,
      phuongThuc,
      tongTien: don.tongTien,
      danhSachVe
    });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ message: 'Lỗi xác nhận thanh toán: ' + error.message });
  } finally {
    conn.release();
  }
};

// 3. Lấy lịch sử đơn đặt vé & vé điện tử QR của khách hàng đang đăng nhập (FR12, FR13)
exports.getVeCuaToi = async (req, res) => {
  try {
    const khachId = req.user.id;

    // Lấy danh sách đơn đặt vé thành công của khách
    const [donRows] = await pool.query(
      `SELECT 
         d.id AS donId,
         d.tongTien,
         d.trangThai AS trangThaiDon,
         p.id AS phimId,
         p.ten AS tenPhim,
         p.thoiLuong,
         p.gioiHanTuoi,
         sc.id AS suatId,
         sc.batDau,
         sc.ketThuc,
         ph.ten AS tenPhong,
         ph.loaiPhong,
         tt.phuongThuc,
         tt.maGiaoDich,
         tt.thoiGian AS thoiGianThanhToan
       FROM DonDatVe d
       JOIN SuatChieu sc ON d.suatId = sc.id
       JOIN Phim p ON sc.phimId = p.id
       JOIN Phong ph ON sc.phongId = ph.id
       LEFT JOIN ThanhToan tt ON tt.donId = d.id AND tt.trangThai = 'ThanhCong'
       WHERE d.khachId = ? AND d.trangThai = 'ThanhCong'
       ORDER BY d.id DESC`,
      [khachId]
    );

    // Gắn danh sách vé QR từng ghế vào từng đơn
    for (const don of donRows) {
      const [veRows] = await pool.query(
        `SELECT 
           v.id AS veId,
           v.maQR,
           v.trangThai,
           v.thoiGianSuDung,
           g.ten AS tenGhe,
           lg.ten AS loaiGhe,
           gs.giaChot AS giaVe
         FROM GheSuat gs
         JOIN Ghe g ON gs.gheId = g.id
         JOIN LoaiGhe lg ON g.loaiGheId = lg.id
         JOIN Ve v ON v.suatId = gs.suatId AND v.gheId = gs.gheId
         WHERE gs.donId = ?
         ORDER BY g.hang ASC, g.cot ASC`,
        [don.donId]
      );
      don.danhSachVe = veRows;
    }

    res.json(donRows);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy danh sách vé của tôi: ' + error.message });
  }
};