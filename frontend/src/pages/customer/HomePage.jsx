import { useEffect, useState } from 'react';
import {
  Tabs,
  Input,
  Row,
  Col,
  Card,
  Tag,
  Button,
  Empty,
  Typography,
  Carousel,
  Skeleton,
  Space,
  Badge
} from 'antd';
import {
  ClockCircleOutlined,
  CalendarOutlined,
  FireOutlined,
  PlayCircleOutlined,
  SearchOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

const { Title, Text, Paragraph } = Typography;

// Tạo ảnh dự phòng nội bộ (không phụ thuộc mạng ngoài) khi phim chưa có poster hoặc link ảnh lỗi
function taoPosterDuPhong(tenPhim = 'ALPHA CINEMA') {
  const safeText = encodeURIComponent(tenPhim.slice(0, 28));
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%230f2342"/><stop offset="100%" stop-color="%231b365d"/></linearGradient></defs><rect width="400" height="600" fill="url(%23g)"/><circle cx="200" cy="230" r="54" fill="none" stroke="%2394a3b8" stroke-width="3"/><polygon points="188,208 188,252 224,230" fill="%23f8fafc"/><text x="50%" y="340" dominant-baseline="middle" text-anchor="middle" fill="%23ffffff" font-family="Arial, sans-serif" font-size="20" font-weight="bold">${safeText}</text><text x="50%" y="375" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="Arial, sans-serif" font-size="13">ALPHA CINEMA</text></svg>`;
}

// Màu nhãn giới hạn độ tuổi
function layMauDoTuoi(tuoi) {
  switch (tuoi) {
    case 'P':
      return 'green';
    case 'K':
      return 'cyan';
    case 'T13':
      return 'gold';
    case 'T16':
      return 'orange';
    case 'T18':
      return 'red';
    default:
      return 'blue';
  }
}

// Chuẩn hóa danh sách thể loại (hỗ trợ cả dạng chuỗi hoặc mảng từ API)
function layDanhSachTheLoai(phim) {
  if (Array.isArray(phim.theLoais)) {
    return phim.theLoais.map((item) => (typeof item === 'string' ? item : item.ten));
  }
  if (typeof phim.theLoai === 'string' && phim.theLoai.trim() !== '') {
    return phim.theLoai.split(',').map((t) => t.trim());
  }
  return ['Phim chiếu rạp'];
}

function HomePage() {
  const [danhSachPhim, setDanhSachPhim] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('DangChieu');
  const [tuKhoa, setTuKhoa] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const taiDanhSachPhim = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get('/phim');
        const duLieu = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setDanhSachPhim(duLieu);
      } catch (error) {
        console.error('Lỗi tải danh sách phim:', error);
        setDanhSachPhim([]);
      } finally {
        setLoading(false);
      }
    };

    taiDanhSachPhim();
  }, []);

  // Lọc phim theo tab Đang chiếu / Sắp chiếu và từ khóa tìm kiếm
  const phimDangChieu = danhSachPhim.filter((p) => p.trangThai === 'DangChieu');
  const phimSapChieu = danhSachPhim.filter((p) => p.trangThai === 'SapChieu');

  const danhSachLoc = danhSachPhim.filter(
    (phim) =>
      phim.trangThai === tab &&
      phim.ten?.toLowerCase().includes(tuKhoa.trim().toLowerCase())
  );

  // Lấy tối đa 3 phim đang chiếu làm Banner trượt đầu trang
  const phimNoiBat = phimDangChieu.slice(0, 3);

  return (
    <div>
      {/* 1. BANNER TRÌNH CHIẾU PHIM NỔI BẬT */}
      {!loading && phimNoiBat.length > 0 && (
        <div
          style={{
            borderRadius: 16,
            overflow: 'hidden',
            marginBottom: 28,
            boxShadow: '0 10px 25px rgba(27, 54, 93, 0.18)'
          }}
        >
          <Carousel autoplay autoplaySpeed={4500}>
            {phimNoiBat.map((phim) => (
              <div key={phim.id}>
                <div
                  style={{
                    background:
                      'linear-gradient(125deg, #0b192c 0%, #1b365d 55%, #274c82 100%)',
                    padding: '32px 36px',
                    color: '#ffffff'
                  }}
                >
                  <Row gutter={[24, 24]} align="middle">
                    <Col xs={24} md={16}>
                      <Space style={{ marginBottom: 12 }}>
                        <Tag color="red" style={{ fontWeight: 600, border: 'none' }}>
                          <FireOutlined /> PHIM HOT TUẦN NÀY
                        </Tag>
                        <Tag color={layMauDoTuoi(phim.gioiHanTuoi)} style={{ fontWeight: 700 }}>
                          {phim.gioiHanTuoi || 'P'}
                        </Tag>
                      </Space>

                      <Title
                        level={2}
                        style={{ color: '#ffffff', margin: '0 0 10px 0' }}
                      >
                        {phim.ten}
                      </Title>

                      <Space wrap style={{ color: '#cbd5e1', marginBottom: 14 }}>
                        <span>
                          <ClockCircleOutlined /> {phim.thoiLuong} phút
                        </span>
                        <span>•</span>
                        <span>{layDanhSachTheLoai(phim).join(', ')}</span>
                      </Space>

                      <Paragraph
                        ellipsis={{ rows: 2 }}
                        style={{
                          color: '#e2e8f0',
                          fontSize: 15,
                          maxWidth: 620,
                          marginBottom: 20
                        }}
                      >
                        {phim.moTa ||
                          'Trải nghiệm điện ảnh sống động với hệ thống âm thanh vòm và màn hình sắc nét tại Alpha Cinema.'}
                      </Paragraph>

                      <Button
                        type="primary"
                        danger
                        size="large"
                        icon={<PlayCircleOutlined />}
                        onClick={() => navigate(`/phim/${phim.id}`)}
                        style={{ fontWeight: 600, paddingInline: 24 }}
                      >
                        Đặt vé ngay
                      </Button>
                    </Col>

                    <Col
                      xs={0}
                      md={8}
                      style={{ display: 'flex', justifyContent: 'flex-end' }}
                    >
                      <img
                        src={phim.poster || taoPosterDuPhong(phim.ten)}
                        alt={phim.ten}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = taoPosterDuPhong(phim.ten);
                        }}
                        style={{
                          width: 175,
                          height: 250,
                          objectFit: 'cover',
                          borderRadius: 12,
                          border: '2px solid rgba(255,255,255,0.25)',
                          boxShadow: '0 8px 20px rgba(0,0,0,0.4)'
                        }}
                      />
                    </Col>
                  </Row>
                </div>
              </div>
            ))}
          </Carousel>
        </div>
      )}

      {/* 2. THANH CHUYỂN TAB & TÌM KIẾM PHIM */}
      <Card
        bodyStyle={{ padding: '8px 20px' }}
        style={{ marginBottom: 24, borderRadius: 12 }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <Tabs
            activeKey={tab}
            onChange={(key) => setTab(key)}
            style={{ marginBottom: -16 }}
            items={[
              {
                key: 'DangChieu',
                label: (
                  <span style={{ fontWeight: 600, fontSize: 15 }}>
                    Phim đang chiếu{' '}
                    <Badge
                      count={phimDangChieu.length}
                      style={{ backgroundColor: '#1b365d', marginLeft: 4 }}
                    />
                  </span>
                )
              },
              {
                key: 'SapChieu',
                label: (
                  <span style={{ fontWeight: 600, fontSize: 15 }}>
                    Phim sắp chiếu{' '}
                    <Badge
                      count={phimSapChieu.length}
                      style={{ backgroundColor: '#64748b', marginLeft: 4 }}
                    />
                  </span>
                )
              }
            ]}
          />

          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            placeholder="Tìm nhanh theo tên phim..."
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            style={{ width: 280, maxWidth: '100%' }}
          />
        </div>
      </Card>

      {/* 3. LƯỚI HIỂN THỊ DANH SÁCH PHIM */}
      {loading ? (
        <Row gutter={[20, 24]}>
          {[1, 2, 3, 4].map((item) => (
            <Col key={item} xs={24} sm={12} md={8} lg={6}>
              <Card style={{ borderRadius: 12 }}>
                <Skeleton.Image
                  active
                  style={{ width: '100%', height: 280, marginBottom: 16 }}
                />
                <Skeleton active paragraph={{ rows: 2 }} />
              </Card>
            </Col>
          ))}
        </Row>
      ) : danhSachLoc.length === 0 ? (
        <Card style={{ borderRadius: 12, padding: '32px 0' }}>
          <Empty description="Không tìm thấy bộ phim phù hợp với từ khóa của bạn." />
        </Card>
      ) : (
        <Row gutter={[20, 24]}>
          {danhSachLoc.map((phim) => {
            const theLoais = layDanhSachTheLoai(phim);
            return (
              <Col key={phim.id} xs={24} sm={12} md={8} lg={6}>
                <Card
                  className="movie-card"
                  hoverable
                  onClick={() => navigate(`/phim/${phim.id}`)}
                  cover={
                    <div className="movie-poster-wrap">
                      <img
                        className="movie-poster-img"
                        src={phim.poster || taoPosterDuPhong(phim.ten)}
                        alt={phim.ten}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = taoPosterDuPhong(phim.ten);
                        }}
                      />

                      {/* Nhãn độ tuổi góc trên bên trái */}
                      <Tag
                        color={layMauDoTuoi(phim.gioiHanTuoi)}
                        style={{
                          position: 'absolute',
                          top: 12,
                          left: 12,
                          fontWeight: 700,
                          fontSize: 13,
                          padding: '2px 8px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.35)'
                        }}
                      >
                        {phim.gioiHanTuoi || 'P'}
                      </Tag>

                      {/* Nhãn thời lượng góc trên bên phải */}
                      <span
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          background: 'rgba(15, 23, 42, 0.8)',
                          color: '#ffffff',
                          fontSize: 12,
                          fontWeight: 600,
                          padding: '3px 8px',
                          borderRadius: 6
                        }}
                      >
                        <ClockCircleOutlined /> {phim.thoiLuong}p
                      </span>
                    </div>
                  }
                >
                  <div>
                    <Title
                      level={5}
                      ellipsis={{ rows: 1 }}
                      title={phim.ten}
                      style={{ margin: '0 0 8px 0', color: '#0f172a' }}
                    >
                      {phim.ten}
                    </Title>

                    <div style={{ marginBottom: 10 }}>
                      {theLoais.slice(0, 2).map((tl, idx) => (
                        <Tag key={idx} style={{ marginBottom: 4 }}>
                          {tl}
                        </Tag>
                      ))}
                    </div>

                    {phim.ngayKhoiChieu && (
                      <Text
                        type="secondary"
                        style={{ fontSize: 13, display: 'block', marginBottom: 14 }}
                      >
                        <CalendarOutlined /> Khởi chiếu:{' '}
                        {new Date(phim.ngayKhoiChieu).toLocaleDateString('vi-VN')}
                      </Text>
                    )}
                  </div>

                  <Button
                    type="primary"
                    block
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/phim/${phim.id}`);
                    }}
                    style={{ fontWeight: 600 }}
                  >
                    {tab === 'DangChieu' ? 'Xem chi tiết & Đặt vé' : 'Xem thông tin phim'}
                  </Button>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
}

export default HomePage;