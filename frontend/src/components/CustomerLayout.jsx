import { Layout, Menu, Button, Space, message } from 'antd';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';

const { Header, Content, Footer } = Layout;

function CustomerLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  // Đọc thông tin người dùng đang đăng nhập (nếu có)
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    message.info('Đã đăng xuất.');
    navigate('/');
  };

  const menuItems = [
    { key: '/', label: <Link to="/">Trang chủ</Link> },
    { key: '/ve-cua-toi', label: <Link to="/ve-cua-toi">Vé của tôi</Link> }
  ];

  // Chỉ hiện mục Trang Quản trị nếu là Admin
  if (user?.vaiTro === 'Admin') {
    menuItems.push({ key: '/admin', label: <Link to="/admin">Trang Quản trị</Link> });
  }

  return (
    <Layout style={{ minHeight: '100vh', background: '#f4f6f9' }}>
      <Header
        style={{
          background: '#1b365d',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px'
        }}
      >
        <Link to="/" style={{ color: '#fff', fontSize: 20, fontWeight: 'bold' }}>
          ALPHA CINEMA
        </Link>

        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          style={{ flex: 1, justifyContent: 'center', background: '#1b365d', borderBottom: 'none' }}
        />

        {user ? (
          <Space>
            <span style={{ color: '#fff' }}>Xin chào, {user.hoTen}</span>
            <Button onClick={handleLogout}>Đăng xuất</Button>
          </Space>
        ) : (
          <Button type="primary" danger onClick={() => navigate('/dang-nhap')}>
            Đăng nhập
          </Button>
        )}
      </Header>

      <Content style={{ maxWidth: 1140, width: '100%', margin: '24px auto', padding: '0 16px' }}>
        <Outlet />
      </Content>

      <Footer style={{ textAlign: 'center', background: '#e2e8f0', color: '#475569' }}>
        © 2026 Alpha Cinema — Hệ thống đặt vé xem phim trực tuyến
      </Footer>
    </Layout>
  );
}

export default CustomerLayout;