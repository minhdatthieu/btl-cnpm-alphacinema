import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Tag,
  Typography,
  Empty,
  Button,
  Divider,
  QRCode,
  Spin,
  message
} from 'antd';
import {
  CalendarOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  QrcodeOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text } = Typography;

function MyTicketsPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [danhSachDon, setDanhSachDon] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      message.warning('Vui lòng đăng nhập để xem vé đã đặt của bạn!');
      navigate('/dang-nhap');
      return;
    }

    setUser(JSON.parse(userStr));

    const taiVeCuaToi = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get('/ve/cua-toi');
        setDanhSachDon(res.data || []);
      } catch (error) {
        message.error(error.response?.data?.message || 'Không tải được danh sách vé.');
      } finally {
        setLoading(false);
      }
    };

    taiVeCuaToi();
  }, [navigate]);

  if (!user) return null;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Vé điện tử của tôi
          </Title>
          <Text type="secondary">
            Tài khoản: <strong>{user.hoTen}</strong> ({user.email})
          </Text>
        </div>

        <Button type="primary" onClick={() => navigate('/')}>
          Đặt thêm vé mới
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <Spin size="large" />
        </div>
      ) : danhSachDon.length === 0 ? (
        <Card>
          <Empty description="Bạn chưa có vé đặt nào.">
            <Button type="primary" onClick={() => navigate('/')}>
              Khám phá phim đang chiếu
            </Button>
          </Empty>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {danhSachDon.map((don) => (
            <Card
              key={don.donId}
              title={
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8
                  }}
                >
                  <span>
                    Mã đơn: <Tag color="blue">#{don.donId}</Tag> —{' '}
                    <strong>{don.tenPhim}</strong>
                  </span>
                  <Tag color="green">
                    Đã thanh toán ({don.phuongThuc || 'Trực tuyến'})
                  </Tag>
                </div>
              }
            >
              <Row gutter={[16, 8]} style={{ marginBottom: 12 }}>
                <Col xs={24} sm={8}>
                  <CalendarOutlined /> Ngày chiếu:{' '}
                  <strong>{new Date(don.batDau).toLocaleDateString('vi-VN')}</strong>
                </Col>
                <Col xs={24} sm={8}>
                  <ClockCircleOutlined /> Giờ chiếu:{' '}
                  <strong>
                    {new Date(don.batDau).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}{' '}
                    -{' '}
                    {new Date(don.ketThuc).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </strong>
                </Col>
                <Col xs={24} sm={8}>
                  <EnvironmentOutlined /> Phòng:{' '}
                  <strong>
                    {don.tenPhong} ({don.loaiPhong})
                  </strong>
                </Col>
                <Col xs={24} sm={8}>
                  Mã giao dịch: <Text type="secondary">{don.maGiaoDich}</Text>
                </Col>
                <Col xs={24} sm={8}>
                  Tổng tiền đơn:{' '}
                  <strong style={{ color: '#cf1322' }}>
                    {Number(don.tongTien).toLocaleString('vi-VN')} đ
                  </strong>
                </Col>
              </Row>

              <Divider style={{ margin: '12px 0' }}>
                <QrcodeOutlined /> Danh sách vé điện tử theo từng ghế (
                {don.danhSachVe?.length || 0} vé)
              </Divider>

              <Row gutter={[16, 16]}>
                {(don.danhSachVe || []).map((ve) => (
                  <Col xs={24} sm={12} md={8} key={ve.veId}>
                    <Card
                      size="small"
                      style={{
                        background: '#f8fafc',
                        border: '1px dashed #94a3b8'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 14
                        }}
                      >
                        <QRCode value={ve.maQR} size={96} />

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 16, fontWeight: 'bold', color: '#1b365d' }}>
                            Ghế: {ve.tenGhe}
                          </div>
                          <div style={{ fontSize: 13 }}>
                            Loại ghế: {ve.loaiGhe}
                          </div>
                          <div style={{ fontSize: 13 }}>
                            Giá vé: {Number(ve.giaVe).toLocaleString('vi-VN')} đ
                          </div>
                          <div style={{ marginTop: 4 }}>
                            <Tag color={ve.trangThai === 'ChuaDung' ? 'cyan' : 'default'}>
                              {ve.trangThai === 'ChuaDung' ? 'Chưa sử dụng' : 'Đã sử dụng'}
                            </Tag>
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: '#64748b',
                              marginTop: 4,
                              wordBreak: 'break-all'
                            }}
                          >
                            {ve.maQR}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyTicketsPage;