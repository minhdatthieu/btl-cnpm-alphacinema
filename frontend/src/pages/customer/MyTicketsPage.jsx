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
  Space,
  message
} from 'antd';
import {
  CalendarOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  QrcodeOutlined,
  PlusOutlined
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
      <Card
        bodyStyle={{ padding: '16px 24px' }}
        style={{ marginBottom: 24, borderRadius: 14 }}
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
          <div>
            <Title level={3} style={{ margin: '0 0 4px 0', color: '#0f172a' }}>
              Vé điện tử của tôi
            </Title>
            <Text type="secondary">
              Khách hàng: <strong>{user.hoTen}</strong> • {user.email}
            </Text>
          </div>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/')}
            style={{ fontWeight: 600 }}
          >
            Đặt thêm vé mới
          </Button>
        </div>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <Spin size="large" />
        </div>
      ) : danhSachDon.length === 0 ? (
        <Card style={{ borderRadius: 14, padding: '32px 0' }}>
          <Empty description="Bạn chưa có vé đặt nào thành công.">
            <Button type="primary" onClick={() => navigate('/')}>
              Khám phá phim đang chiếu
            </Button>
          </Empty>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {danhSachDon.map((don) => (
            <Card
              key={don.donId}
              style={{
                borderRadius: 16,
                boxShadow: '0 6px 18px rgba(15, 23, 42, 0.06)'
              }}
              title={
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8
                  }}
                >
                  <Space wrap>
                    <Tag color="blue" style={{ fontWeight: 700, fontSize: 13 }}>
                      Đơn #{don.donId}
                    </Tag>
                    <span style={{ fontSize: 17, fontWeight: 700, color: '#1b365d' }}>
                      {don.tenPhim}
                    </span>
                  </Space>
                  <Tag color="green" style={{ fontWeight: 600 }}>
                    Đã thanh toán ({don.phuongThuc || 'Trực tuyến'})
                  </Tag>
                </div>
              }
            >
              {/* Thông tin suất chiếu */}
              <Row gutter={[16, 8]} style={{ marginBottom: 12, fontSize: 14 }}>
                <Col xs={24} sm={8}>
                  <CalendarOutlined style={{ color: '#1b365d' }} /> Ngày chiếu:{' '}
                  <strong>{new Date(don.batDau).toLocaleDateString('vi-VN')}</strong>
                </Col>
                <Col xs={24} sm={8}>
                  <ClockCircleOutlined style={{ color: '#1b365d' }} /> Giờ chiếu:{' '}
                  <strong>
                    {new Date(don.batDau).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}{' '}
                    –{' '}
                    {new Date(don.ketThuc).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </strong>
                </Col>
                <Col xs={24} sm={8}>
                  <EnvironmentOutlined style={{ color: '#1b365d' }} /> Phòng:{' '}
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

              <Divider style={{ margin: '14px 0 18px 0' }}>
                <QrcodeOutlined /> Thẻ vé điện tử QR ({don.danhSachVe?.length || 0} vé)
              </Divider>

              {/* Danh sách từng cuống vé QR */}
              <Row gutter={[18, 18]}>
                {(don.danhSachVe || []).map((ve) => {
                  const chuaDung = ve.trangThai === 'ChuaDung';
                  return (
                    <Col xs={24} md={12} key={ve.veId}>
                      <div
                        style={{
                          borderRadius: 14,
                          overflow: 'hidden',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)'
                        }}
                      >
                        {/* Dải đầu cuống vé */}
                        <div
                          style={{
                            background: chuaDung ? '#1b365d' : '#64748b',
                            color: '#ffffff',
                            padding: '6px 14px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 12,
                            fontWeight: 600,
                            letterSpacing: 0.5
                          }}
                        >
                          <span>ALPHA CINEMA • E-TICKET</span>
                          <Tag
                            color={chuaDung ? 'cyan' : 'default'}
                            style={{ margin: 0, fontWeight: 700 }}
                          >
                            {chuaDung ? 'CHƯA SỬ DỤNG' : 'ĐÃ SỬ DỤNG'}
                          </Tag>
                        </div>

                        {/* Thân cuống vé chia 2 bên bởi đường xé nét đứt */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: 14,
                            gap: 12
                          }}
                        >
                          {/* Phần trái: Thông tin ghế */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, color: '#64748b' }}>VỊ TRÍ GHẾ</div>
                            <div
                              style={{
                                fontSize: 24,
                                fontWeight: 800,
                                color: '#1b365d',
                                lineHeight: 1.2,
                                marginBottom: 6
                              }}
                            >
                              {ve.tenGhe}
                            </div>
                            <div style={{ fontSize: 13, color: '#334155' }}>
                              Loại ghế: <strong>{ve.loaiGhe}</strong>
                            </div>
                            <div style={{ fontSize: 13, color: '#334155', marginBottom: 6 }}>
                              Giá vé:{' '}
                              <strong>{Number(ve.giaVe).toLocaleString('vi-VN')} đ</strong>
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: '#64748b',
                                background: '#f1f5f9',
                                padding: '3px 6px',
                                borderRadius: 4,
                                wordBreak: 'break-all'
                              }}
                            >
                              {ve.maQR}
                            </div>
                          </div>

                          {/* Phần phải: Mã QR ngăn cách bằng đường gạch đứt */}
                          <div
                            style={{
                              borderLeft: '2px dashed #cbd5e1',
                              paddingLeft: 14,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <QRCode value={ve.maQR} size={104} bordered={false} />
                            <span style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                              Quét tại cổng rạp
                            </span>
                          </div>
                        </div>
                      </div>
                    </Col>
                  );
                })}
              </Row>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyTicketsPage;