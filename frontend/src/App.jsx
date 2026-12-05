import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import CustomerLayout from './components/CustomerLayout';
import AdminLayout from './components/AdminLayout';
import HomePage from './pages/customer/HomePage';
import AuthPage from './pages/customer/AuthPage';
import MovieDetailPage from './pages/customer/MovieDetailPage';
import PaymentPage from './pages/customer/PaymentPage';
import MyTicketsPage from './pages/customer/MyTicketsPage';
import DashboardPage from './pages/admin/DashboardPage';
import MovieManagePage from './pages/admin/MovieManagePage';

function BaoVeAdmin({ children }) {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user || user.vaiTro !== 'Admin') {
      return <Navigate to="/" replace />;
    }
    return children;
  } catch {
    return <Navigate to="/" replace />;
  }
}

function TrangDangPhatTrien({ tieuDe }) {
  return (
    <div style={{ padding: 24, background: '#fff', borderRadius: 12 }}>
      <h3>{tieuDe}</h3>
      <p>Chức năng này đang được xây dựng ở bước tiếp theo.</p>
    </div>
  );
}

function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1b365d',
          borderRadius: 10,
          fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
        }
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<CustomerLayout />}>
            <Route index element={<HomePage />} />
            <Route path="dang-nhap" element={<AuthPage />} />
            <Route path="phim/:id" element={<MovieDetailPage />} />
            <Route path="thanh-toan" element={<PaymentPage />} />
            <Route path="ve-cua-toi" element={<MyTicketsPage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <BaoVeAdmin>
                <AdminLayout />
              </BaoVeAdmin>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="phim" element={<MovieManagePage />} />
            <Route
              path="phong"
              element={<TrangDangPhatTrien tieuDe="Quản lý Phòng chiếu & Sơ đồ ghế" />}
            />
            <Route
              path="suat-chieu"
              element={<TrangDangPhatTrien tieuDe="Quản lý Suất chiếu & Giá vé" />}
            />
            <Route
              path="don-hang"
              element={<TrangDangPhatTrien tieuDe="Quản lý Đơn đặt vé" />}
            />
            <Route
              path="tai-khoan"
              element={<TrangDangPhatTrien tieuDe="Quản lý Tài khoản & Khuyến mãi" />}
            />
          </Route>


        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;