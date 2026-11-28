import { useState, useEffect } from 'react';
import { Tabs, Input, Row, Col, Card, Tag, Button, Empty, Spin, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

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
        setDanhSachPhim(res.data);
      } catch (error) {
        message.error('Không tải được danh sách phim từ máy chủ.');
      } finally {
        setLoading(false);
      }
    };

    taiDanhSachPhim();
  }, []);

  const danhSachLoc = danhSachPhim.filter(
    (phim) =>
      phim.trangThai === tab &&
      phim.ten.toLowerCase().includes(tuKhoa.toLowerCase())
  );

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
        <Tabs
          activeKey={tab}
          onChange={(key) => setTab(key)}
          items={[
            { key: 'DangChieu', label: 'Phim đang chiếu' },
            { key: 'SapChieu', label: 'Phim sắp chiếu' }
          ]}
        />

        <Input.Search
          placeholder="Tìm kiếm theo tên phim..."
          allowClear
          value={tuKhoa}
          onChange={(e) => setTuKhoa(e.target.value)}
          style={{ width: 280 }}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <Spin size="large" />
        </div>
      ) : danhSachLoc.length === 0 ? (
        <Empty description="Không tìm thấy bộ phim nào phù hợp" style={{ marginTop: 40 }} />
      ) : (
        <Row gutter={[20, 20]}>
          {danhSachLoc.map((phim) => (
            <Col xs={24} sm={12} md={6} key={phim.id}>
              <Card
                hoverable
                cover={
                  <div
                    style={{
                      height: 220,
                      background: '#1b365d',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      padding: 12,
                      textAlign: 'center'
                    }}
                  >
                    Poster: {phim.ten}
                  </div>
                }
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div>
                    <Tag color="orange">{phim.gioiHanTuoi}</Tag>
                    {phim.theLoai && <Tag color="blue">{phim.theLoai}</Tag>}
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: 16 }}>{phim.ten}</div>
                  <div style={{ color: '#64748b', fontSize: 13 }}>
                    Thời lượng: {phim.thoiLuong} phút
                  </div>
                  <Button
                    type="primary"
                    danger
                    block
                    onClick={() => navigate(`/phim/${phim.id}`)}
                  >
                    Xem chi tiết & Đặt vé
                  </Button>
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}

export default HomePage;