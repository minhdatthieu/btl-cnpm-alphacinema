import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Row,
  Col,
  Card,
  Radio,
  Button,
  Typography,
  Divider,
  Alert,
  Result,
  Tag,
  message
} from 'antd';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Text } = Typography;

function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const donTaoMoi = location.state?.donTaoMoi;
  const phim = location.state?.phim;
  const suatChon = location.state?.suatChon;

  const [giayConLai, setGiayConLai] = useState(donTaoMoi?.thoiGianGiuGiay || 300);
  const [phuongThuc, setPhuongThuc] = useState('VNPay');
  const [submitting, setSubmitting] = useState(false);
  const [ketQuaThanhToan, setKetQuaThanhToan] = useState(null);

  const user = JSON.parse(localStorage.getItem('user') || 'null');

  useEffect(() => {
    if (!donTaoMoi || !phim || !suatChon) {
      navigate('/');
      return;
    }

    if (ketQuaThanhToan || giayConLai <= 0) return;

    const timer = setInterval(() => {
      setGiayConLai((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [donTaoMoi, phim, suatChon, ketQuaThanhToan, giayConLai, navigate]);

  if (!donTaoMoi || !phim || !suatChon) return null;

  const hetHanGiuGhe = giayConLai === 0 && !ketQuaThanhToan;
  const phut = String(Math.floor(giayConLai / 60)).padStart(2, '0');
  const giay = String(giayConLai % 60).padStart(2, '0');

  const handleXacNhanThanhToan = async () => {
    if (hetHanGiuGhe) {
      message.error('Đã hết thời gian giữ ghế 5 phút, vui lòng chọn lại ghế!');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axiosClient.post('/thanh-toan/xac-nhan', {
        donId: donTaoMoi.donId,
        phuongThuc,
        thanhCong: true
      });

      setKetQuaThanhToan(res.data);
      message.success('Thanh toán thành công! Vé điện tử đã được lưu vào tài khoản.');
    } catch (error) {
      message.error(error.response?.data?.message || 'Thanh toán thất bại, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (ketQuaThanhToan) {
    return (
      <Card>
        <Result
          status="success"
          title="Thanh toán & Đặt vé thành công!"
          subTitle={`Mã đơn hàng: #${ketQuaThanhToan.donId} | Mã giao dịch: ${ketQuaThanhToan.maGiaoDich} (${ketQuaThanhToan.phuongThuc})`}
          extra={[
            <Button
              type="primary"
              key="tickets"
              size="large"
              onClick={() => navigate('/ve-cua-toi')}
            >
              Xem vé điện tử & mã QR ngay
            </Button>,
            <Button key="home" size="large" onClick={() => navigate('/')}>
              Về trang chủ
            </Button>
          ]}
        />
      </Card>
    );
  }

  return (
    <div>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate(`/phim/${phim.id}`)}
        style={{ marginBottom: 16 }}
      >
        Quay lại chọn ghế
      </Button>

      {hetHanGiuGhe ? (
        <Alert
          type="error"
          showIcon
          message="Hết thời gian giữ ghế (5 phút)"
          description="Ghế tạm giữ của bạn đã được giải phóng. Vui lòng quay lại sơ đồ ghế để đặt lại."
          action={
            <Button type="primary" danger onClick={() => navigate(`/phim/${phim.id}`)}>
              Chọn lại ghế
            </Button>
          }
          style={{ marginBottom: 20 }}
        />
      ) : (
        <Alert
          type="warning"
          showIcon
          icon={<ClockCircleOutlined />}
          message={
            <span>
              Thời gian giữ ghế còn lại:{' '}
              <strong style={{ fontSize: 16, color: '#cf1322' }}>
                {phut}:{giay}
              </strong>{' '}
              — Vui lòng hoàn tất thanh toán trước khi hết giờ.
            </span>
          }
          style={{ marginBottom: 20 }}
        />
      )}

      <Row gutter={[20, 20]}>
        <Col xs={24} lg={14}>
          <Card title="1. Chọn phương thức thanh toán trực tuyến">
            <Radio.Group
              value={phuongThuc}
              onChange={(e) => setPhuongThuc(e.target.value)}
              disabled={hetHanGiuGhe}
              style={{ width: '100%' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Card
                  size="small"
                  style={{
                    borderColor: phuongThuc === 'VNPay' ? '#1b365d' : '#e2e8f0',
                    background: phuongThuc === 'VNPay' ? '#f0f5ff' : '#fff'
                  }}
                >
                  <Radio value="VNPay">
                    <strong>Cổng thanh toán VNPay QR</strong> — Quét mã QR qua ứng dụng ngân hàng
                  </Radio>
                </Card>

                <Card
                  size="small"
                  style={{
                    borderColor: phuongThuc === 'MoMo' ? '#1b365d' : '#e2e8f0',
                    background: phuongThuc === 'MoMo' ? '#f0f5ff' : '#fff'
                  }}
                >
                  <Radio value="MoMo">
                    <strong>Ví điện tử MoMo</strong> — Thanh toán nhanh qua ví MoMo
                  </Radio>
                </Card>

                <Card
                  size="small"
                  style={{
                    borderColor: phuongThuc === 'NganHang' ? '#1b365d' : '#e2e8f0',
                    background: phuongThuc === 'NganHang' ? '#f0f5ff' : '#fff'
                  }}
                >
                  <Radio value="NganHang">
                    <strong>Thẻ ATM nội địa / Chuyển khoản ngân hàng</strong>
                  </Radio>
                </Card>
              </div>
            </Radio.Group>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title="2. Tóm tắt đơn đặt vé">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <Text type="secondary">Mã đơn hàng: </Text>
                <Tag color="blue">#{donTaoMoi.donId}</Tag>
              </div>
              {user && (
                <div>
                  <Text type="secondary">Khách hàng: </Text>
                  <Text strong>
                    {user.hoTen} ({user.email})
                  </Text>
                </div>
              )}
              <div>
                <Text type="secondary">Phim: </Text>
                <Text strong>{phim.ten}</Text>
              </div>
              <div>
                <Text type="secondary">Suất chiếu: </Text>
                <Text strong>
                  {new Date(suatChon.batDau).toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                  })}{' '}
                  ({suatChon.tenPhong})
                </Text>
              </div>

              <Divider style={{ margin: '8px 0' }} />

              <Text strong>Chi tiết ghế đã giữ:</Text>
              {donTaoMoi.danhSachGhe.map((g) => (
                <div
                  key={g.gheId}
                  style={{ display: 'flex', justifyContent: 'space-between' }}
                >
                  <span>
                    Ghế <strong>{g.tenGhe}</strong> ({g.loaiGhe})
                  </span>
                  <span>{Number(g.giaChot).toLocaleString('vi-VN')} đ</span>
                </div>
              ))}

              <Divider style={{ margin: '8px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text strong style={{ fontSize: 16 }}>
                  Tổng thanh toán:
                </Text>
                <Text strong style={{ fontSize: 22, color: '#cf1322' }}>
                  {Number(donTaoMoi.tongTien).toLocaleString('vi-VN')} đ
                </Text>
              </div>

              <Button
                type="primary"
                size="large"
                icon={<CheckCircleOutlined />}
                block
                loading={submitting}
                disabled={hetHanGiuGhe}
                onClick={handleXacNhanThanhToan}
                style={{ marginTop: 12 }}
              >
                Xác nhận thanh toán
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default PaymentPage;