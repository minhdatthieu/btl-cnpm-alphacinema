import axios from 'axios';

const axiosClient = axios.create({
  baseURL: 'http://localhost:5000/api'
});

// Tự động đính kèm token vào mọi request nếu người dùng đã đăng nhập
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosClient;