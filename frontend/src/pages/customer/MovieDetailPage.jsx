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
  Tooltip,
  message
} from 'antd';
import {
  ClockCircleOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  ArrowLeftOutlined,
  UserOutlined,
  GlobalOutlined,
  CheckCircleFilled
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text, Paragraph } = Typography;

function formatGio(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatNgay(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('vi-VN');
}

function taoPosterDuPhong(tenPhim = 'ALPHA CINEMA') {
  const safeText = encodeURIComponent(tenPhim.slice(0, 26));
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="%230f2342"/><text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="%23ffffff" font-family="Arial, sans-serif" font-size="22" font-weight="bold">${safeText}</text><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="Arial, sans-serif" font-size="14">ALPHA CINEMA</text></svg>`;
}

function layChuoiTheLoai(phim) {
  if (Array.isArray(phim?.theLoais)) {
    return phim.theLoais.map((item) => (typeof item === 'string' ? item : item.ten)).join(', ');
  }
  if (Array.isArray(phim?.theLoai)) {
    return phim.theLoai.map((item) => (typeof item === 'string' ? item : item.ten)).join(', ');
  }
  return typeof phim?.theLoai === 'string' ? phim.theLoai : '';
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

  // 1. Lấy chi tiết phim & danh sách suất chiếu
  useEffect(() => {
    const taiChiTietPhim = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get(`/phim/${id}`);
        const payload = res.data?.data || res.data;
        setPhim(payload?.phim || payload);
        const suats = payload?.suatChieu || res.data?.suatChieu || [];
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
        setDanhSachGhe(res.data?.danhSachGhe || []);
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

  // 3. Giữ ghế 5 phút trong MySQL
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
      const resGhe = await axiosClient.get(`/suat-chieu/${suatChon.id}/ghe`);
      setDanhSachGhe(resGhe.data?.danhSachGhe || []);
      setGheDangChon([]);
    } finally {
      setSubmitting(false);
    }
  };

  const layStyleGhe = (ghe) => {
    const isSelected = gheDangChon.some((item) => item.id === ghe.id);
    const isCouple = ghe.loaiGhe === 'Doi' || ghe.loaiGhe === 'Đôi';
    const isVip = ghe.loaiGhe === 'VIP';

    const baseStyle = {
      width: 44,
      height: 38,
      borderRadius: '9px 9px 3px 3px',
      fontWeight: 700,
      fontSize: 12,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      userSelect: 'none',
      transition: 'all 0.18s ease',
      marginLeft: Number(ghe.cot) === 5 ? 20 : 0
    };

    if (ghe.trangThai === 'DaDat') {
      return {
        ...baseStyle,
        background: '#e2e8f0',
        color: '#94a3b8',
        border: '1px solid #cbd5e1',
        borderBottom: '3px solid #cbd5e1',
        cursor: 'not-allowed'
      };
    }

    if (ghe.trangThai === 'DangGiu') {
      return {
        ...baseStyle,
        background: '#fef3c7',
        color: '#b45309',
        border: '1px solid #f59e0b',
        borderBottom: '3px solid #d97706',
        cursor: 'not-allowed'
      };
    }

    if (isSelected) {
      return {
        ...baseStyle,
        background: '#1b365d',
        color: '#ffffff',
        border: '1px solid #1b365d',
        borderBottom: '3px solid #0f2342',
        boxShadow: '0 4px 10px rgba(27, 54, 93, 0.35)',
        transform: 'translateY(-2px)',
        cursor: 'pointer'
      };
    }

    let borderColor = '#94a3b8';
    let bg = '#ffffff';
    if (isVip) {
      borderColor = '#f59e0b';
      bg = '#fffbeb';
    } else if (isCouple) {
      borderColor = '#ec4899';
      bg = '#fdf2f8';
    }

    return {
      ...baseStyle,
      background: bg,
      color: '#1e293b',
      border: `1.5px solid ${borderColor}`,
      borderBottom: `3.5px solid ${borderColor}`,
      cursor: 'pointer'
    };
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!phim) {
    return <Empty description="Không tìm thấy thông tin phim" />;
  }

  const danhSachSoHang = [...new Set(danhSachGhe.map((g) => g.hang))].sort((a, b) => a - b);
  const chuoiTheLoai = layChuoiTheLoai(phim);

  return (
    <div>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/')}
        style={{ marginBottom: 16, fontWeight: 500 }}
      >
        Quay lại danh sách phim
      </Button>

      {/* PHẦN 1: HERO THÔNG TIN CHI TIẾT PHIM */}
      <Card
        styles={{ body: { padding: 0 } }}
        style={{
          marginBottom: 24,
          borderRadius: 16,
          overflow: 'hidden',
          border: 'none',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)'
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1b365d 100%)',
            padding: '28px 32px',
            color: '#ffffff'
          }}
        >
          <Row gutter={[28, 24]} align="middle">
            <Col xs={24} sm={8} md={6}>
              <img
                src={phim.poster || taoPosterDuPhong(phim.ten)}
                alt={phim.ten}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = taoPosterDuPhong(phim.ten);
                }}
                style={{
                  width: '100%',
                  maxWidth: 220,
                  height: 310,
                  objectFit: 'cover',
                  borderRadius: 12,
                  display: 'block',
                  margin: '0 auto',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.45)',
                  border: '2px solid rgba(255,255,255,0.2)'
                }}
              />
            </Col>

            <Col xs={24} sm={16} md={18}>
              <Space wrap style={{ marginBottom: 10 }}>
                <Tag color="red" style={{ fontWeight: 700, fontSize: 13 }}>
                  {phim.gioiHanTuoi || 'P'}
                </Tag>
                {chuoiTheLoai && (
                  <Tag color="blue" style={{ fontSize: 13 }}>
                    {chuoiTheLoai}
                  </Tag>
                )}
                <Tag icon={<ClockCircleOutlined />} style={{ fontSize: 13 }}>
                  {phim.thoiLuong} phút
                </Tag>
              </Space>

              <Title level={2} style={{ color: '#ffffff', margin: '0 0 12px 0' }}>
                {phim.ten}
              </Title>

              <Paragraph style={{ color: '#cbd5e1', fontSize: 15, lineHeight: 1.65 }}>
                {phim.moTa || 'Chưa có mô tả chi tiết cho bộ phim này.'}
              </Paragraph>

              <Divider style={{ borderColor: 'rgba(255,255,255,0.15)', margin: '16px 0' }} />

              <Row gutter={[16, 10]} style={{ color: '#e2e8f0', fontSize: 14 }}>
                <Col xs={24} sm={12}>
                  <UserOutlined style={{ color: '#60a5fa', marginRight: 6 }} />
                  <Text style={{ color: '#94a3b8' }}>Đạo diễn: </Text>
                  <strong style={{ color: '#fff' }}>{phim.daoDien || 'Đang cập nhật'}</strong>
                </Col>
                <Col xs={24} sm={12}>
                  <CalendarOutlined style={{ color: '#60a5fa', marginRight: 6 }} />
                  <Text style={{ color: '#94a3b8' }}>Khởi chiếu: </Text>
                  <strong style={{ color: '#fff' }}>
                    {phim.ngayKhoiChieu ? formatNgay(phim.ngayKhoiChieu) : 'Đang cập nhật'}
                  </strong>
                </Col>
                <Col xs={24} sm={12}>
                  <GlobalOutlined style={{ color: '#60a5fa', marginRight: 6 }} />
                  <Text style={{ color: '#94a3b8' }}>Ngôn ngữ: </Text>
                  <strong style={{ color: '#fff' }}>{phim.ngonNgu || 'Tiếng Việt'}</strong>
                </Col>
                <Col xs={24}>
                  <Text style={{ color: '#94a3b8' }}>Diễn viên: </Text>
                  <strong style={{ color: '#fff' }}>{phim.dienVien || 'Đang cập nhật'}</strong>
                </Col>
              </Row>
            </Col>
          </Row>
        </div>
      </Card>

      {/* PHẦN 2: CHỌN SUẤT CHIẾU */}
      <Card
        title={<span style={{ fontSize: 16 }}>1. Chọn lịch chiếu & khung giờ</span>}
        style={{ marginBottom: 24, borderRadius: 14 }}
      >
        {danhSachSuat.length === 0 ? (
          <Empty description="Phim này hiện chưa có lịch chiếu." />
        ) : (
          <Row gutter={[14, 14]}>
            {danhSachSuat.map((suat) => {
              const conHieuLuc = Number(suat.conHieuLuc) === 1;
              const dangChon = suatChon?.id === suat.id;
              return (
                <Col key={suat.id} xs={24} sm={12} md={8} lg={6}>
                  <div
                    onClick={() => handleChonSuat(suat)}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 12,
                      border: dangChon
                        ? '2px solid #1b365d'
                        : '1px solid #cbd5e1',
                      background: !conHieuLuc
                        ? '#f1f5f9'
                        : dangChon
                        ? '#eff6ff'
                        : '#ffffff',
                      opacity: conHieuLuc ? 1 : 0.6,
                      cursor: conHieuLuc ? 'pointer' : 'not-allowed',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 4
                      }}
                    >
                      <span
                        style={{
                          fontSize: 18,
                          fontWeight: 700,
                          color: dangChon ? '#1b365d' : '#0f172a'
                        }}
                      >
                        {formatGio(suat.batDau)}
                      </span>
                      <Tag color={dangChon ? 'blue' : 'default'} style={{ margin: 0 }}>
                        {suat.loaiPhong}
                      </Tag>
                    </div>

                    <div style={{ fontSize: 13, color: '#475569' }}>
                      <CalendarOutlined /> {formatNgay(suat.batDau)} •{' '}
                      <EnvironmentOutlined /> {suat.tenPhong}
                    </div>

                    <div
                      style={{
                        marginTop: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        color: conHieuLuc ? '#cf1322' : '#64748b'
                      }}
                    >
                      {conHieuLuc
                        ? `Từ ${Number(suat.giaCoBan).toLocaleString('vi-VN')} đ`
                        : 'Suất chiếu đã qua giờ'}
                    </div>
                  </div>
                </Col>
              );
            })}
          </Row>
        )}
      </Card>

      {/* PHẦN 3: SƠ ĐỒ GHẾ RẠP & TÓM TẮT VÉ */}
      {suatChon && (
        <Row gutter={[24, 24]} align="top">
          <Col xs={24} lg={16}>
            <Card
              title={
                <span style={{ fontSize: 16 }}>
                  2. Chọn ghế ngồi — {suatChon.tenPhong} ({formatGio(suatChon.batDau)})
                </span>
              }
              style={{ borderRadius: 14 }}
            >
              <div style={{ maxWidth: 460, margin: '8px auto 32px auto', textAlign: 'center' }}>
                <div
                  style={{
                    height: 10,
                    background: 'linear-gradient(90deg, #94a3b8, #1b365d, #94a3b8)',
                    borderRadius: '50% 50% 0 0 / 100% 100% 0 0',
                    boxShadow: '0 14px 28px -4px rgba(27, 54, 93, 0.5)'
                  }}
                />
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: 4,
                    color: '#64748b'
                  }}
                >
                  MÀN HÌNH CHIẾU
                </div>
              </div>

              {loadingGhe ? (
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <Spin />
                </div>
              ) : (
                <div style={{ overflowX: 'auto', paddingBottom: 12 }}>
                  <div
                    style={{
                      minWidth: 480,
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
                          <Text
                            strong
                            style={{ width: 22, color: '#64748b', textAlign: 'center' }}
                          >
                            {kyTuHang}
                          </Text>

                          {gheTrongHang.map((ghe) => {
                            const giaGhe = giaCoBan + Number(ghe.phuThu || 0);
                            return (
                              <Tooltip
                                key={ghe.id}
                                title={`Ghế ${ghe.ten} (${ghe.loaiGhe}) — ${giaGhe.toLocaleString(
                                  'vi-VN'
                                )}đ`}
                              >
                                <div
                                  style={layStyleGhe(ghe)}
                                  onClick={() => handleBamGhe(ghe)}
                                >
                                  {ghe.ten}
                                </div>
                              </Tooltip>
                            );
                          })}

                          <Text
                            strong
                            style={{ width: 22, color: '#64748b', textAlign: 'center' }}
                          >
                            {kyTuHang}
                          </Text>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <Divider style={{ margin: '20px 0 16px 0' }} />

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: '12px 20px',
                  fontSize: 13,
                  background: '#f8fafc',
                  padding: '12px 16px',
                  borderRadius: 10
                }}
              >
                <Space size={6}>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#fff', border: '1.5px solid #94a3b8', borderBottom: '3px solid #94a3b8', borderRadius: '5px 5px 2px 2px' }} />
                  <span>Thường</span>
                </Space>
                <Space size={6}>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#fffbeb', border: '1.5px solid #f59e0b', borderBottom: '3px solid #f59e0b', borderRadius: '5px 5px 2px 2px' }} />
                  <span>VIP (+20k)</span>
                </Space>
                <Space size={6}>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#fdf2f8', border: '1.5px solid #ec4899', borderBottom: '3px solid #ec4899', borderRadius: '5px 5px 2px 2px' }} />
                  <span>Đôi (+50k)</span>
                </Space>
                <Space size={6}>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#1b365d', borderRadius: '5px 5px 2px 2px' }} />
                  <span>Đang chọn</span>
                </Space>
                <Space size={6}>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '5px 5px 2px 2px' }} />
                  <span>Đang giữ</span>
                </Space>
                <Space size={6}>
                  <span style={{ display: 'inline-block', width: 18, height: 18, background: '#e2e8f0', borderRadius: '5px 5px 2px 2px' }} />
                  <span>Đã đặt</span>
                </Space>
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card
              title={<span style={{ fontSize: 16 }}>3. Tóm tắt vé đang chọn</span>}
              style={{ position: 'sticky', top: 88, borderRadius: 14 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <Text type="secondary">Phim: </Text>
                  <Text strong style={{ fontSize: 15 }}>
                    {phim.ten}
                  </Text>
                </div>
                <div>
                  <Text type="secondary">Suất chiếu: </Text>
                  <Text strong>
                    {formatGio(suatChon.batDau)} — {formatNgay(suatChon.batDau)}
                  </Text>
                </div>
                <div>
                  <Text type="secondary">Phòng chiếu: </Text>
                  <Text strong>
                    {suatChon.tenPhong} ({suatChon.loaiPhong})
                  </Text>
                </div>

                <Divider style={{ margin: '8px 0' }} />

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 8
                    }}
                  >
                    <Text type="secondary">Ghế đã chọn ({gheDangChon.length}/8):</Text>
                  </div>

                  {gheDangChon.length === 0 ? (
                    <Alert
                      type="info"
                      showIcon
                      message="Bấm vào ghế trống trên sơ đồ để chọn"
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {gheDangChon.map((g) => (
                        <div
                          key={g.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: '#f8fafc',
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: '1px solid #e2e8f0'
                          }}
                        >
                          <span>
                            <Tag color="blue" style={{ fontWeight: 700 }}>
                              {g.ten}
                            </Tag>
                            <span style={{ fontSize: 13 }}>{g.loaiGhe}</span>
                          </span>
                          <Text strong>
                            {(giaCoBan + Number(g.phuThu || 0)).toLocaleString('vi-VN')} đ
                          </Text>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Divider style={{ margin: '8px 0' }} />

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <Text strong style={{ fontSize: 16 }}>
                    Tổng thanh toán:
                  </Text>
                  <Text strong style={{ fontSize: 22, color: '#cf1322' }}>
                    {tongTien.toLocaleString('vi-VN')} đ
                  </Text>
                </div>

                <Button
                  type="primary"
                  danger
                  size="large"
                  icon={<CheckCircleFilled />}
                  block
                  loading={submitting}
                  disabled={gheDangChon.length === 0}
                  onClick={handleTiepTucThanhToan}
                  style={{ marginTop: 10, height: 46, fontWeight: 600 }}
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