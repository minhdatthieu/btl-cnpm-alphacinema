import { Row, Col, Card, Statistic, Table, Tag, Typography } from 'antd';

const { Title } = Typography;

function DashboardPage() {
  const donGanDay = [
    { key: 1, maDon: 'DH001', khachHang: 'Nguyễn Văn A', phim: 'Lật Mặt 8', tongTien: 180000, trangThai: 'ThanhCong' },
    { key: 2, maDon: 'DH002', khachHang: 'Trần Thị B', phim: 'Thám Tử Lừng Danh Conan', tongTien: 90000, trangThai: 'ChoThanhToan' }
  ];

  const cotBang = [
    { title: 'Mã đơn', dataIndex: 'maDon', key: 'maDon' },
    { title: 'Khách hàng', dataIndex: 'khachHang', key: 'khachHang' },
    { title: 'Phim', dataIndex: 'phim', key: 'phim' },
    {
      title: 'Tổng tiền',
      dataIndex: 'tongTien',
      key: 'tongTien',
      render: (tien) => `${tien.toLocaleString('vi-VN')} đ`
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (tt) => (
        <Tag color={tt === 'ThanhCong' ? 'green' : 'gold'}>
          {tt === 'ThanhCong' ? 'Thành công' : 'Chờ thanh toán'}
        </Tag>
      )
    }
  ];

  return (
    <div>
      <Title level={3} style={{ marginTop: 0 }}>Tổng quan hoạt động rạp</Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Doanh thu (Thành công)" value={12450000} suffix="đ" /></Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Số vé đã bán" value={142} suffix="vé" /></Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Phim đang chiếu" value={8} suffix="phim" /></Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Suất chiếu hôm nay" value={16} suffix="suất" /></Card>
        </Col>
      </Row>

      <Card title="Đơn đặt vé gần đây">
        <Table dataSource={donGanDay} columns={cotBang} pagination={false} scroll={{ x: 600 }} />
      </Card>
    </div>
  );
}

export default DashboardPage;