import { ConfigProvider, Card } from 'antd';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import CustomerLayout from './components/CustomerLayout';
import AdminLayout from './components/AdminLayout';
import HomePage from './pages/customer/HomePage';
import AuthPage from './pages/customer/AuthPage';
import MovieDetailPage from './pages/customer/MovieDetailPage';
import PaymentPage from './pages/customer/PaymentPage';
import MyTicketsPage from './pages/customer/MyTicketsPage';
import DashboardPage from './pages/admin/DashboardPage';
import MovieManagePage from './pages/admin/MovieManagePage';

function TrangDangPhatTrien({ tieuDe }) {
  return (
    <Card title={tieuDe}>
      Chức năng này đang được xây dựng ở bước tiếp theo.
    </Card>
  );
}

function AdminRoute({ children }) {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  if (!user) return <Navigate to="/dang-nhap" replace />;
  if (user.vaiTro !== 'Admin') return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#1b365d' } }}>
      <BrowserRouter>
        <Routes>
          {/* Website Khách hàng */}
          <Route path="/" element={<CustomerLayout />}>
            <Route index element={<HomePage />} />
            <Route path="phim/:id" element={<MovieDetailPage />} />
            <Route path="thanh-toan" element={<PaymentPage />} />
            <Route path="ve-cua-toi" element={<MyTicketsPage />} />
            <Route path="dang-nhap" element={<AuthPage />} />
          </Route>

          {/* Website Quản trị (chỉ dành cho Admin) */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="phim" element={<MovieManagePage />} />
            <Route path="phong" element={<TrangDangPhatTrien tieuDe="Quản lý Phòng & Sơ đồ ghế" />} />
            <Route path="suat-chieu" element={<TrangDangPhatTrien tieuDe="Quản lý Suất chiếu" />} />
            <Route path="don-hang" element={<TrangDangPhatTrien tieuDe="Quản lý Đơn đặt vé" />} />
            <Route path="tai-khoan" element={<TrangDangPhatTrien tieuDe="Quản lý Tài khoản & Khuyến mãi" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;