import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Row,
  Col,
  Card,
  Tag,
  Button,
  Typography,
  Space,
  Divider,
  Alert,
  Spin,
  Empty,
  message
} from 'antd';
import {
  ClockCircleOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text, Paragraph } = Typography;

// Hàm định dạng ngày giờ từ MySQL DATETIME
function formatGio(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function formatNgay(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('vi-VN');
}

function MovieDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [phim, setPhim] = useState(null);
  const [danhSachSuat, setDanhSachSuat] = useState([]);
  const [suatChon, setSuatChon] = useState(null);
  const [danhSachGhe, setDanhSachGhe] = useState([]);
  const [gheDangChon, setGheDangChon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingGhe, setLoadingGhe] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // 1. Lấy thông tin chi tiết phim và danh sách suất chiếu
  useEffect(() => {
    const taiChiTietPhim = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get(`/phim/${id}`);
        setPhim(res.data.phim);
        const suats = res.data.suatChieu || [];
        setDanhSachSuat(suats);

        const suatHopLe = suats.find((s) => Number(s.conHieuLuc) === 1);
        if (suatHopLe) {
          setSuatChon(suatHopLe);
        }
      } catch (error) {
        message.error(error.response?.data?.message || 'Không tải được thông tin phim.');
      } finally {
        setLoading(false);
      }
    };

    taiChiTietPhim();
  }, [id]);

  // 2. Lấy sơ đồ ghế mỗi khi đổi suất chiếu
  useEffect(() => {
    if (!suatChon) return;

    const taiSoDoGhe = async () => {
      try {
        setLoadingGhe(true);
        const res = await axiosClient.get(`/suat-chieu/${suatChon.id}/ghe`);
        setDanhSachGhe(res.data.danhSachGhe || []);
      } catch (error) {
        message.error('Không tải được sơ đồ ghế của suất chiếu.');
      } finally {
        setLoadingGhe(false);
      }
    };

    taiSoDoGhe();
  }, [suatChon]);

  const handleChonSuat = (suat) => {
    if (Number(suat.conHieuLuc) !== 1) return;
    setSuatChon(suat);
    setGheDangChon([]);
  };

  const handleBamGhe = (ghe) => {
    if (ghe.trangThai !== 'Trong') return;

    const daChon = gheDangChon.some((item) => item.id === ghe.id);
    if (daChon) {
      setGheDangChon(gheDangChon.filter((item) => item.id !== ghe.id));
    } else {
      if (gheDangChon.length >= 8) {
        message.warning('Mỗi đơn chỉ được chọn tối đa 8 ghế.');
        return;
      }
      setGheDangChon([...gheDangChon, ghe]);
    }
  };

  const giaCoBan = Number(suatChon?.giaCoBan || 0);
  const tongTien = gheDangChon.reduce(
    (tong, ghe) => tong + giaCoBan + Number(ghe.phuThu || 0),
    0
  );

  // 3. Gọi API POST /api/dat-ve để khóa ghế 5 phút trong MySQL
  const handleTiepTucThanhToan = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      message.warning('Vui lòng đăng nhập tài khoản khách hàng để đặt vé!');
      navigate('/dang-nhap');
      return;
    }

    if (gheDangChon.length === 0) {
      message.error('Vui lòng chọn ít nhất 1 ghế để đặt vé!');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axiosClient.post('/dat-ve', {
        suatId: suatChon.id,
        gheIds: gheDangChon.map((g) => g.id)
      });

      navigate('/thanh-toan', {
        state: {
          donTaoMoi: res.data,
          phim,
          suatChon
        }
      });
    } catch (error) {
      message.error(error.response?.data?.message || 'Không thể giữ ghế, vui lòng thử lại.');
      // Tải lại sơ đồ ghế mới nhất nếu có ghế vừa bị đặt trùng
      const resGhe = await axiosClient.get(`/suat-chieu/${suatChon.id}/ghe`);
      setDanhSachGhe(resGhe.data.danhSachGhe || []);
      setGheDangChon([]);
    } finally {
      setSubmitting(false);
    }
  };

  const layStyleGhe = (ghe) => {
    const isSelected = gheDangChon.some((item) => item.id === ghe.id);
    const baseStyle = {
      width: 44,
      height: 38,
      borderRadius: 6,
      fontWeight: 'bold',
      fontSize: 12,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      userSelect: 'none'
    };

    if (ghe.trangThai === 'DaDat') {
      return { ...baseStyle, background: '#cbd5e1', color: '#64748b', border: '1px solid #94a3b8', cursor: 'not-allowed' };
    }
    if (ghe.trangThai === 'DangGiu') {
      return { ...baseStyle, background: '#fef3c7', color: '#b45309', border: '1px solid #f59e0b', cursor: 'not-allowed' };
    }
    if (isSelected) {
      return { ...baseStyle, background: '#1b365d', color: '#ffffff', border: '1px solid #1b365d', cursor: 'pointer' };
    }

    let borderColor = '#94a3b8';
    if (ghe.loaiGhe === 'VIP') borderColor = '#faad14';
    if (ghe.loaiGhe === 'Doi' || ghe.loaiGhe === 'Đôi') borderColor = '#eb2f96';

    return {
      ...baseStyle,
      background: '#ffffff',
      color: '#1e293b',
      border: `2px solid ${borderColor}`,
      cursor: 'pointer'
    };
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!phim) {
    return <Empty description="Không tìm thấy thông tin phim" />;
  }

  // Nhóm danh sách ghế theo số hàng (1, 2, 3...)
  const danhSachSoHang = [...new Set(danhSachGhe.map((g) => g.hang))].sort((a, b) => a - b);

  return (
    <div>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/')}
        style={{ marginBottom: 16 }}
      >
        Quay lại danh sách phim
      </Button>

      {/* THÔNG TIN CHI TIẾT PHIM */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[24, 24]}>
          <Col xs={24} md={7}>
            <div
              style={{
                height: 290,
                background: '#1b365d',
                color: '#fff',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                fontWeight: 'bold',
                padding: 16,
                textAlign: 'center'
              }}
            >
              POSTER: {phim.ten}
            </div>
          </Col>

          <Col xs={24} md={17}>
            <Space align="center" style={{ marginBottom: 8 }}>
              <Tag color="orange" style={{ fontSize: 14, padding: '2px 8px' }}>
                {phim.gioiHanTuoi}
              </Tag>
              <Title level={3} style={{ margin: 0 }}>
                {phim.ten}
              </Title>
            </Space>

            <Paragraph style={{ color: '#475569', marginTop: 8 }}>
              {phim.moTa || 'Chưa có mô tả cho bộ phim này.'}
            </Paragraph>

            <Divider style={{ margin: '12px 0' }} />

            <Row gutter={[12, 8]}>
              <Col xs={24} sm={12}>
                <Text strong>Thể loại: </Text>
                <Text>{phim.theLoai || 'Đang cập nhật'}</Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text strong>Thời lượng: </Text>
                <Text>{phim.thoiLuong} phút</Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text strong>Đạo diễn: </Text>
                <Text>{phim.daoDien || 'Đang cập nhật'}</Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text strong>Khởi chiếu: </Text>
                <Text>{phim.ngayKhoiChieu ? formatNgay(phim.ngayKhoiChieu) : 'Đang cập nhật'}</Text>
              </Col>
              <Col xs={24}>
                <Text strong>Diễn viên: </Text>
                <Text>{phim.dienVien || 'Đang cập nhật'}</Text>
              </Col>
              <Col xs={24}>
                <Text strong>Ngôn ngữ: </Text>
                <Text>{phim.ngonNgu || 'Tiếng Việt'}</Text>
              </Col>
            </Row>
          </Col>
        </Row>
      </Card>

      {/* CHỌN SUẤT CHIẾU */}
      <Card title="1. Chọn ngày chiếu & giờ chiếu" style={{ marginBottom: 24 }}>
        {danhSachSuat.length === 0 ? (
          <Empty description="Phim này hiện chưa có lịch chiếu." />
        ) : (
          <Space wrap size="middle">
            {danhSachSuat.map((suat) => {
              const conHieuLuc = Number(suat.conHieuLuc) === 1;
              const dangChon = suatChon?.id === suat.id;
              return (
                <Button
                  key={suat.id}
                  type={dangChon ? 'primary' : 'default'}
                  disabled={!conHieuLuc}
                  onClick={() => handleChonSuat(suat)}
                  style={{ height: 'auto', padding: '10px 16px', textAlign: 'left' }}
                >
                  <div>
                    <CalendarOutlined /> <strong>{formatNgay(suat.batDau)}</strong> —{' '}
                    <ClockCircleOutlined /> <strong>{formatGio(suat.batDau)}</strong>
                  </div>
                  <div style={{ fontSize: 12 }}>
                    <EnvironmentOutlined /> {suat.tenPhong} ({suat.loaiPhong}) | Từ{' '}
                    {Number(suat.giaCoBan).toLocaleString('vi-VN')}đ
                    {!conHieuLuc && ' (Đã qua giờ)'}
                  </div>
                </Button>
              );
            })}
          </Space>
        )}
      </Card>

      {/* SƠ ĐỒ GHẾ & TÓM TẮT */}
      {suatChon && (
        <Row gutter={[20, 20]}>
          <Col xs={24} lg={16}>
            <Card
              title={`2. Chọn ghế ngồi — ${suatChon.tenPhong} (${formatGio(suatChon.batDau)})`}
            >
              <div
                style={{
                  background: '#cbd5e1',
                  textAlign: 'center',
                  padding: '8px',
                  borderRadius: '4px 4px 24px 24px',
                  fontWeight: 'bold',
                  color: '#334155',
                  marginBottom: 24,
                  letterSpacing: 3
                }}
              >
                MÀN HÌNH CHIẾU
              </div>

              {loadingGhe ? (
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <Spin />
                </div>
              ) : (
                <div style={{ overflowX: 'auto', paddingBottom: 12 }}>
                  <div
                    style={{
                      minWidth: 460,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      alignItems: 'center'
                    }}
                  >
                    {danhSachSoHang.map((soHang) => {
                      const gheTrongHang = danhSachGhe.filter((g) => g.hang === soHang);
                      const kyTuHang = gheTrongHang[0]?.ten?.charAt(0) || soHang;
                      return (
                        <div
                          key={soHang}
                          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                        >
                          <Text strong style={{ width: 20 }}>
                            {kyTuHang}
                          </Text>
                          {gheTrongHang.map((ghe) => (
                            <div
                              key={ghe.id}
                              style={layStyleGhe(ghe)}
                              onClick={() => handleBamGhe(ghe)}
                              title={`${ghe.ten} - Ghế ${ghe.loaiGhe} (${(
                                giaCoBan + Number(ghe.phuThu || 0)
                              ).toLocaleString('vi-VN')}đ)`}
                            >
                              {ghe.ten}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <Divider style={{ margin: '16px 0' }} />

              <Space wrap size="large" style={{ fontSize: 13 }}>
                <Space>
                  <span style={{ display: 'inline-block', width: 18, height: 18, border: '2px solid #94a3b8', borderRadius: 4 }} />
                  <span>Trống (Thường)</span>
                </Space>
                <Space>
                  <span style={{ display: 'inline-block', width: 18, height: 18, border: '2px solid #faad14', borderRadius: 4 }} />
                  <span>VIP (+20.000đ)</span>
                </Space>
                <Space>
                  <span style={{ display: 'inline-block', width: 18, height: 18, border: '2px solid #eb2f96', borderRadius: 4 }} />
                  <span>Đôi (+50.000đ)</span>
                </Space>
                <Space>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#1b365d', borderRadius: 4 }} />
                  <span>Đang chọn</span>
                </Space>
                <Space>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 4 }} />
                  <span>Đang giữ</span>
                </Space>
                <Space>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#cbd5e1', borderRadius: 4 }} />
                  <span>Đã đặt</span>
                </Space>
              </Space>
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card title="3. Thông tin vé đang chọn">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <Text type="secondary">Phim: </Text>
                  <Text strong>{phim.ten}</Text>
                </div>
                <div>
                  <Text type="secondary">Suất chiếu: </Text>
                  <Text strong>
                    {formatGio(suatChon.batDau)} — {formatNgay(suatChon.batDau)}
                  </Text>
                </div>
                <div>
                  <Text type="secondary">Phòng chiếu: </Text>
                  <Text strong>{suatChon.tenPhong}</Text>
                </div>

                <Divider style={{ margin: '8px 0' }} />

                <div>
                  <Text type="secondary">Ghế đã chọn ({gheDangChon.length}):</Text>
                  {gheDangChon.length === 0 ? (
                    <Alert
                      type="info"
                      showIcon
                      message="Chưa chọn ghế nào"
                      style={{ marginTop: 8 }}
                    />
                  ) : (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {gheDangChon.map((g) => (
                        <div
                          key={g.id}
                          style={{ display: 'flex', justifyContent: 'space-between' }}
                        >
                          <span>
                            Ghế <strong>{g.ten}</strong> ({g.loaiGhe})
                          </span>
                          <span>
                            {(giaCoBan + Number(g.phuThu || 0)).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Divider style={{ margin: '8px 0' }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong style={{ fontSize: 16 }}>
                    Tổng tiền:
                  </Text>
                  <Text strong style={{ fontSize: 20, color: '#cf1322' }}>
                    {tongTien.toLocaleString('vi-VN')} đ
                  </Text>
                </div>

                <Button
                  type="primary"
                  danger
                  size="large"
                  block
                  loading={submitting}
                  disabled={gheDangChon.length === 0}
                  onClick={handleTiepTucThanhToan}
                  style={{ marginTop: 8 }}
                >
                  Tiếp tục thanh toán
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
}

export default MovieDetailPage;