CREATE DATABASE IF NOT EXISTS alpha_cinema
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE alpha_cinema;

-- 1. Bảng Tài khoản (KhachHang, NhanVien, Admin)
CREATE TABLE TaiKhoan (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  hoTen VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  matKhauBam VARCHAR(255) NOT NULL,
  vaiTro VARCHAR(30) NOT NULL DEFAULT 'KhachHang',
  trangThai VARCHAR(30) NOT NULL DEFAULT 'HoatDong'
);

-- 2. Bảng Thể loại
CREATE TABLE TheLoai (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL UNIQUE
);

-- 3. Bảng Phim
CREATE TABLE Phim (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(200) NOT NULL,
  thoiLuong INT NOT NULL CHECK (thoiLuong > 0),
  daoDien VARCHAR(150),
  dienVien TEXT,
  ngonNgu VARCHAR(100),
  gioiHanTuoi VARCHAR(20),
  ngayKhoiChieu DATE,
  moTa TEXT,
  poster VARCHAR(500),
  trailer VARCHAR(500),
  trangThai VARCHAR(30) NOT NULL DEFAULT 'DangChieu'
);

-- 4. Bảng Phim - Thể loại (Khóa chính ghép)
CREATE TABLE PhimTheLoai (
  phimId BIGINT NOT NULL,
  theLoaiId BIGINT NOT NULL,
  PRIMARY KEY (phimId, theLoaiId),
  FOREIGN KEY (phimId) REFERENCES Phim(id) ON DELETE CASCADE,
  FOREIGN KEY (theLoaiId) REFERENCES TheLoai(id) ON DELETE CASCADE
);

-- 5. Bảng Phòng chiếu
CREATE TABLE Phong (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL UNIQUE,
  sucChua INT NOT NULL CHECK (sucChua > 0),
  loaiPhong VARCHAR(30) NOT NULL DEFAULT '2D',
  trangThai VARCHAR(30) NOT NULL DEFAULT 'HoatDong'
);

-- 6. Bảng Loại ghế & Phụ thu
CREATE TABLE LoaiGhe (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(50) NOT NULL UNIQUE,
  phuThu DECIMAL(12, 2) NOT NULL DEFAULT 0
);

-- 7. Bảng Ghế (Chống trùng vị trí hàng - cột trong cùng phòng)
CREATE TABLE Ghe (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  phongId BIGINT NOT NULL,
  loaiGheId BIGINT NOT NULL,
  ten VARCHAR(20) NOT NULL,
  hang INT NOT NULL,
  cot INT NOT NULL,
  trangThai VARCHAR(30) NOT NULL DEFAULT 'HoatDong',
  UNIQUE KEY uq_ghe_phong_hang_cot (phongId, hang, cot),
  FOREIGN KEY (phongId) REFERENCES Phong(id) ON DELETE CASCADE,
  FOREIGN KEY (loaiGheId) REFERENCES LoaiGhe(id)
);

-- 8. Bảng Suất chiếu
CREATE TABLE SuatChieu (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  phimId BIGINT NOT NULL,
  phongId BIGINT NOT NULL,
  batDau DATETIME NOT NULL,
  ketThuc DATETIME NOT NULL,
  giaCoBan DECIMAL(12, 2) NOT NULL CHECK (giaCoBan >= 0),
  trangThai VARCHAR(30) NOT NULL DEFAULT 'DangMo',
  FOREIGN KEY (phimId) REFERENCES Phim(id),
  FOREIGN KEY (phongId) REFERENCES Phong(id)
);

-- 9. Bảng Khuyến mãi
CREATE TABLE KhuyenMai (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(150) NOT NULL,
  tyLeGiam DECIMAL(12, 2) NOT NULL CHECK (tyLeGiam >= 0 AND tyLeGiam <= 100),
  batDau DATETIME NOT NULL,
  ketThuc DATETIME NOT NULL,
  trangThai VARCHAR(30) NOT NULL DEFAULT 'HoatDong'
);

-- 10. Bảng Đơn đặt vé
CREATE TABLE DonDatVe (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  khachId BIGINT NOT NULL,
  suatId BIGINT NOT NULL,
  khuyenMaiId BIGINT NULL,
  tongTien DECIMAL(12, 2) NOT NULL DEFAULT 0,
  thoiGianDat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  hetHan DATETIME NOT NULL,
  trangThai VARCHAR(30) NOT NULL DEFAULT 'ChoThanhToan',
  FOREIGN KEY (khachId) REFERENCES TaiKhoan(id),
  FOREIGN KEY (suatId) REFERENCES SuatChieu(id),
  FOREIGN KEY (khuyenMaiId) REFERENCES KhuyenMai(id)
);

-- 11. Bảng Ghế theo suất (Khóa chính ghép suatId, gheId)
CREATE TABLE GheSuat (
  suatId BIGINT NOT NULL,
  gheId BIGINT NOT NULL,
  donId BIGINT NULL,
  trangThai VARCHAR(30) NOT NULL DEFAULT 'Trong',
  hetHan DATETIME NULL,
  giaChot DECIMAL(12, 2) NOT NULL DEFAULT 0,
  PRIMARY KEY (suatId, gheId),
  FOREIGN KEY (suatId) REFERENCES SuatChieu(id) ON DELETE CASCADE,
  FOREIGN KEY (gheId) REFERENCES Ghe(id) ON DELETE CASCADE,
  FOREIGN KEY (donId) REFERENCES DonDatVe(id) ON DELETE SET NULL
);

-- 12. Bảng Thanh toán (Hỗ trợ lưu nhiều lần thử thanh toán)
CREATE TABLE ThanhToan (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  donId BIGINT NOT NULL,
  phuongThuc VARCHAR(50) NOT NULL,
  maGiaoDich VARCHAR(100) UNIQUE,
  soTien DECIMAL(12, 2) NOT NULL,
  thoiGian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  trangThai VARCHAR(30) NOT NULL DEFAULT 'ChoXuLy',
  FOREIGN KEY (donId) REFERENCES DonDatVe(id) ON DELETE CASCADE
);

-- 13. Bảng Vé điện tử (Mỗi ghế suất tối đa 1 vé, có mã QR duy nhất)
CREATE TABLE Ve (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  suatId BIGINT NOT NULL,
  gheId BIGINT NOT NULL,
  maQR VARCHAR(255) NOT NULL UNIQUE,
  trangThai VARCHAR(30) NOT NULL DEFAULT 'ChuaDung',
  thoiGianSuDung DATETIME NULL,
  UNIQUE KEY uq_ve_suat_ghe (suatId, gheId),
  FOREIGN KEY (suatId, gheId) REFERENCES GheSuat(suatId, gheId) ON DELETE CASCADE
);

-- Dữ liệu mẫu ban đầu để kiểm thử nhanh
INSERT INTO TheLoai (ten) VALUES ('Hành động'), ('Kinh dị'), ('Tình cảm'), ('Hoạt hình');
INSERT INTO LoaiGhe (ten, phuThu) VALUES ('Thuong', 0), ('VIP', 20000), ('Doi', 50000);
INSERT INTO Phong (ten, sucChua, loaiPhong) VALUES ('Phòng 01', 48, '2D'), ('Phòng 02', 48, 'IMAX');