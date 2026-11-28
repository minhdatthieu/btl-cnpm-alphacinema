const { pool } = require('./src/config/db');

async function seedData() {
  try {
    // 1. Tạo 48 ghế (6 hàng x 8 cột) cho Phòng 01 (id=1) và Phòng 02 (id=2) nếu chưa có
    const [gheCount] = await pool.query('SELECT COUNT(*) AS total FROM Ghe');
    if (gheCount[0].total === 0) {
      const kyTuHang = ['A', 'B', 'C', 'D', 'E', 'F'];
      for (const phongId of [1, 2]) {
        for (let hang = 1; hang <= 6; hang++) {
          // Hàng 1-2: Thường (id=1), Hàng 3-5: VIP (id=2), Hàng 6: Đôi (id=3)
          let loaiGheId = 1;
          if (hang >= 3 && hang <= 5) loaiGheId = 2;
          if (hang === 6) loaiGheId = 3;

          for (let cot = 1; cot <= 8; cot++) {
            const tenGhe = `${kyTuHang[hang - 1]}${cot}`;
            await pool.query(
              'INSERT INTO Ghe (phongId, loaiGheId, ten, hang, cot) VALUES (?, ?, ?, ?, ?)',
              [phongId, loaiGheId, tenGhe, hang, cot]
            );
          }
        }
      }
      console.log(' Đã tạo 96 ghế (48 ghế/phòng) cho Phòng 01 và Phòng 02.');
    }

    // 2. Tạo 4 phim mẫu nếu bảng Phim đang trống
    const [phimCount] = await pool.query('SELECT COUNT(*) AS total FROM Phim');
    if (phimCount[0].total === 0) {
      const dsPhim = [
        ['Lật Mặt 8', 120, 'Lý Hải', 'Quốc Cường, Võ Thành Tâm', 'Tiếng Việt', 'T13', '2026-04-30', 'Câu chuyện cảm động về tình cảm gia đình miền Tây.', 'DangChieu'],
        ['Thám Tử Lừng Danh Conan', 110, 'Chika Nagaoka', 'Minami Takayama', 'Phụ đề Việt', 'P', '2026-05-15', 'Conan đối mặt âm mưu bí ẩn trên đảo biệt lập.', 'DangChieu'],
        ['Vùng Đất Câm Lặng', 105, 'Michael Sarnoski', 'Lupita Nyong’o', 'Phụ đề Việt', 'T16', '2026-05-20', 'Cuộc sinh tồn nghẹt thở trước sinh vật săn mồi theo âm thanh.', 'DangChieu'],
        ['Hành Tinh Cát 3', 155, 'Denis Villeneuve', 'Timothée Chalamet, Zendaya', 'Phụ đề Việt', 'T13', '2026-12-20', 'Cuộc chiến giành quyền kiểm soát hành tinh sa mạc Arrakis.', 'SapChieu']
      ];

      for (const p of dsPhim) {
        const [resPhim] = await pool.query(
          `INSERT INTO Phim (ten, thoiLuong, daoDien, dienVien, ngonNgu, gioiHanTuoi, ngayKhoiChieu, moTa, trangThai)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          p
        );
        // Gắn tạm thể loại id = 1 cho mỗi phim
        await pool.query('INSERT INTO PhimTheLoai (phimId, theLoaiId) VALUES (?, ?)', [resPhim.insertId, 1]);
      }
      console.log(' Đã tạo 4 bộ phim mẫu.');
    }

    // 3. Tạo suất chiếu mẫu (1 suất đã qua giờ hôm qua + 2 suất ngày mai)
    const [suatCount] = await pool.query('SELECT COUNT(*) AS total FROM SuatChieu');
    if (suatCount[0].total === 0) {
      const [phims] = await pool.query('SELECT id FROM Phim ORDER BY id ASC LIMIT 2');
      const phim1 = phims[0]?.id || 1;
      const phim2 = phims[1]?.id || 2;

      // Suất đã qua giờ (ngày hôm qua) -> để kiểm tra khóa suất hết hạn
      await pool.query(
        `INSERT INTO SuatChieu (phimId, phongId, batDau, ketThuc, giaCoBan)
         VALUES (?, 1, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 1 DAY), INTERVAL 2 HOUR), 75000)`,
        [phim1]
      );

      // Suất còn hiệu lực (ngày mai lúc 19:30 và 21:45)
      const [suatMoi] = await pool.query(
        `INSERT INTO SuatChieu (phimId, phongId, batDau, ketThuc, giaCoBan)
         VALUES (?, 1, CONCAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), ' 19:30:00'), CONCAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), ' 21:30:00'), 85000)`,
        [phim1]
      );

      await pool.query(
        `INSERT INTO SuatChieu (phimId, phongId, batDau, ketThuc, giaCoBan)
         VALUES (?, 2, CONCAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), ' 20:00:00'), CONCAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), ' 21:50:00'), 100000)`,
        [phim2]
      );

      // Đánh dấu mẫu 2 ghế C4, C5 của suất mới tạo thành 'DaDat'
      const [ghes] = await pool.query("SELECT id FROM Ghe WHERE phongId = 1 AND ten IN ('C4', 'C5')");
      for (const g of ghes) {
        await pool.query(
          "INSERT INTO GheSuat (suatId, gheId, giaChot, trangThai) VALUES (?, ?, 105000, 'DaDat')",
          [suatMoi.insertId, g.id]
        );
      }

      console.log(' Đã tạo các suất chiếu mẫu và 2 ghế đã đặt (C4, C5).');
    }

    process.exit(0);
  } catch (error) {
    console.error(' Lỗi nạp dữ liệu mẫu:', error.message);
    process.exit(1);
  }
}

seedData();