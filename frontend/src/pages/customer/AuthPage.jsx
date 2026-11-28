import { useState } from 'react';
import { Card, Tabs, Form, Input, Button, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

function AuthPage() {
  const [activeTab, setActiveTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Xử lý đăng nhập
  const onLogin = async (values) => {
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/login', values);
      const { token, user } = res.data;

      // Lưu phiên đăng nhập vào trình duyệt
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      message.success(`Xin chào, ${user.hoTen}!`);

      // Chuyển hướng đúng khu vực theo vai trò
      if (user.vaiTro === 'Admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (error) {
      message.error(error.response?.data?.message || 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  // Xử lý đăng ký
  const onRegister = async (values) => {
    setLoading(true);
    try {
      await axiosClient.post('/auth/register', {
        hoTen: values.hoTen,
        email: values.email,
        matKhau: values.matKhau
      });
      message.success('Đăng ký thành công! Hãy đăng nhập để tiếp tục.');
      setActiveTab('login');
    } catch (error) {
      message.error(error.response?.data?.message || 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: '40px auto' }}>
      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          centered
          items={[
            {
              key: 'login',
              label: 'Đăng nhập',
              children: (
                <Form layout="vertical" onFinish={onLogin}>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: 'Vui lòng nhập email!' },
                      { type: 'email', message: 'Email không đúng định dạng!' }
                    ]}
                  >
                    <Input placeholder="vd: khachhang@gmail.com" />
                  </Form.Item>

                  <Form.Item
                    label="Mật khẩu"
                    name="matKhau"
                    rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
                  >
                    <Input.Password placeholder="Nhập mật khẩu" />
                  </Form.Item>

                  <Button type="primary" htmlType="submit" block loading={loading}>
                    Đăng nhập
                  </Button>
                </Form>
              )
            },
            {
              key: 'register',
              label: 'Đăng ký',
              children: (
                <Form layout="vertical" onFinish={onRegister}>
                  <Form.Item
                    label="Họ và tên"
                    name="hoTen"
                    rules={[{ required: true, message: 'Vui lòng nhập họ tên!' }]}
                  >
                    <Input placeholder="vd: Nguyễn Văn A" />
                  </Form.Item>

                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: 'Vui lòng nhập email!' },
                      { type: 'email', message: 'Email không đúng định dạng!' }
                    ]}
                  >
                    <Input placeholder="vd: nguyenvana@gmail.com" />
                  </Form.Item>

                  <Form.Item
                    label="Mật khẩu"
                    name="matKhau"
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu!' },
                      { min: 6, message: 'Mật khẩu phải từ 6 ký tự trở lên!' }
                    ]}
                  >
                    <Input.Password placeholder="Ít nhất 6 ký tự" />
                  </Form.Item>

                  <Form.Item
                    label="Xác nhận mật khẩu"
                    name="xacNhanMatKhau"
                    dependencies={['matKhau']}
                    rules={[
                      { required: true, message: 'Vui lòng nhập lại mật khẩu!' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('matKhau') === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                        }
                      })
                    ]}
                  >
                    <Input.Password placeholder="Nhập lại mật khẩu" />
                  </Form.Item>

                  <Button type="primary" htmlType="submit" block loading={loading}>
                    Tạo tài khoản
                  </Button>
                </Form>
              )
            }
          ]}
        />
      </Card>
    </div>
  );
}

export default AuthPage;