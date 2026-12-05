import { Layout, Menu, Button, Space, Avatar, message } from 'antd';
import {
  VideoCameraOutlined,
  UserOutlined,
  LogoutOutlined,
  LoginOutlined,
  HomeOutlined,
  TagOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';

const { Header, Content, Footer } = Layout;

function CustomerLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    message.info('Đã đăng xuất tài khoản.');
    navigate('/');
  };

  const menuItems = [
    {
      key: '/',
      icon: <HomeOutlined />,
      label: <Link to="/">Trang chủ</Link>
    },
    {
      key: '/ve-cua-toi',
      icon: <TagOutlined />,
      label: <Link to="/ve-cua-toi">Vé của tôi</Link>
    }
  ];

  // Chỉ hiện mục Trang Quản trị nếu tài khoản có quyền Admin
  if (user?.vaiTro === 'Admin') {
    menuItems.push({
      key: '/admin',
      icon: <SettingOutlined />,
      label: <Link to="/admin">Trang Quản trị</Link>
    });
  }

  return (
    <Layout style={{ minHeight: '100vh', background: '#f4f6f9' }}>
      <Header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          background: '#1b365d',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)'
        }}
      >
        {/* Logo thương hiệu */}
        <Link
          to="/"
          style={{
            color: '#ffffff',
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            textDecoration: 'none'
          }}
        >
          <span
            style={{
              background: '#ef4444',
              width: 34,
              height: 34,
              borderRadius: 8,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <VideoCameraOutlined style={{ fontSize: 18, color: '#fff' }} />
          </span>
          <span>ALPHA CINEMA</span>
        </Link>

        {/* Menu điều hướng chính */}
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          style={{
            flex: 1,
            justifyContent: 'center',
            background: 'transparent',
            borderBottom: 'none',
            fontSize: 15,
            fontWeight: 500
          }}
        />

        {/* Khu vực tài khoản */}
        {user ? (
          <Space size="middle">
            <Space style={{ color: '#f8fafc' }}>
              <Avatar
                size="small"
                icon={<UserOutlined />}
                style={{ backgroundColor: '#3b82f6' }}
              />
              <span style={{ fontWeight: 500 }}>{user.hoTen}</span>
            </Space>
            <Button
              size="small"
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              style={{ borderRadius: 6 }}
            >
              Đăng xuất
            </Button>
          </Space>
        ) : (
          <Button
            type="primary"
            danger
            icon={<LoginOutlined />}
            onClick={() => navigate('/dang-nhap')}
            style={{ fontWeight: 600 }}
          >
            Đăng nhập
          </Button>
        )}
      </Header>

      <Content
        style={{
          maxWidth: 1180,
          width: '100%',
          margin: '24px auto',
          padding: '0 16px'
        }}
      >
        <Outlet />
      </Content>

      <Footer
        style={{
          textAlign: 'center',
          background: '#1e293b',
          color: '#cbd5e1',
          padding: '24px 16px',
          marginTop: 40
        }}
      >
        <div style={{ fontWeight: 600, color: '#ffffff', marginBottom: 4 }}>
          ALPHA CINEMA — HỆ THỐNG ĐẶT VÉ XEM PHIM TRỰC TUYẾN
        </div>
        <div style={{ fontSize: 13 }}>
          Đặt vé nhanh chóng • Giữ ghế tức thời • Vé điện tử QR tiện lợi
        </div>
      </Footer>
    </Layout>
  );
}

export default CustomerLayout;