import { Layout, Menu } from 'antd';
import {
  DashboardOutlined,
  VideoCameraOutlined,
  DesktopOutlined,
  CalendarOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  RollbackOutlined
} from '@ant-design/icons';
import { Link, Outlet, useLocation } from 'react-router-dom';

const { Sider, Content } = Layout;

function AdminLayout() {
  const location = useLocation();

  const menuItems = [
    { key: '/admin', icon: <DashboardOutlined />, label: <Link to="/admin">Tổng quan</Link> },
    { key: '/admin/phim', icon: <VideoCameraOutlined />, label: <Link to="/admin/phim">Phim & Thể loại</Link> },
    { key: '/admin/phong', icon: <DesktopOutlined />, label: <Link to="/admin/phong">Phòng & Ghế</Link> },
    { key: '/admin/suat-chieu', icon: <CalendarOutlined />, label: <Link to="/admin/suat-chieu">Suất chiếu</Link> },
    { key: '/admin/don-hang', icon: <ShoppingCartOutlined />, label: <Link to="/admin/don-hang">Đơn đặt vé</Link> },
    { key: '/admin/tai-khoan', icon: <UserOutlined />, label: <Link to="/admin/tai-khoan">Tài khoản & KM</Link> },
    { key: '/', icon: <RollbackOutlined />, label: <Link to="/">Về trang Khách</Link> }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0" style={{ background: '#1b365d' }}>
        <div
          style={{
            color: '#fff',
            fontSize: 18,
            fontWeight: 'bold',
            textAlign: 'center',
            padding: '18px 12px',
            borderBottom: '1px solid rgba(255,255,255,0.15)'
          }}
        >
          ALPHA ADMIN
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          style={{ background: '#1b365d' }}
        />
      </Sider>

      <Content style={{ padding: 24, background: '#f4f6f9' }}>
        <Outlet />
      </Content>
    </Layout>
  );
}

export default AdminLayout;