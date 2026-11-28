import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Tag,
  Space,
  Popconfirm,
  Typography,
  message
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title } = Typography;

function MovieManagePage() {
  const [danhSachPhim, setDanhSachPhim] = useState([]);
  const [danhSachTheLoai, setDanhSachTheLoai] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [moModal, setMoModal] = useState(false);
  const [phimDangSua, setPhimDangSua] = useState(null);
  const [form] = Form.useForm();

  // Tải danh sách phim và thể loại từ MySQL
  const taiDuLieu = async () => {
    try {
      setLoading(true);
      const [resPhim, resTheLoai] = await Promise.all([
        axiosClient.get('/phim'),
        axiosClient.get('/phim/the-loai')
      ]);
      setDanhSachPhim(resPhim.data || []);
      setDanhSachTheLoai(resTheLoai.data || []);
    } catch (error) {
      message.error('Không tải được dữ liệu phim và thể loại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    taiDuLieu();
  }, []);

  // Mở form thêm phim mới
  const handleMoThemMoi = () => {
    setPhimDangSua(null);
    form.resetFields();
    form.setFieldsValue({
      gioiHanTuoi: 'P',
      ngonNgu: 'Tiếng Việt',
      trangThai: 'DangChieu'
    });
    setMoModal(true);
  };

  // Mở form sửa phim hiện có
  const handleMoSua = (phim) => {
    setPhimDangSua(phim);

    const mangTheLoaiId = phim.theLoaiIds
      ? String(phim.theLoaiIds).split(',').map((id) => Number(id))
      : [];

    const ngayFormat = phim.ngayKhoiChieu
      ? new Date(phim.ngayKhoiChieu).toISOString().split('T')[0]
      : '';

    form.setFieldsValue({
      ten: phim.ten,
      theLoaiIds: mangTheLoaiId,
      thoiLuong: phim.thoiLuong,
      daoDien: phim.daoDien,
      dienVien: phim.dienVien,
      ngonNgu: phim.ngonNgu,
      gioiHanTuoi: phim.gioiHanTuoi,
      ngayKhoiChieu: ngayFormat,
      moTa: phim.moTa,
      trangThai: phim.trangThai
    });
    setMoModal(true);
  };

  // Lưu phim (Thêm mới hoặc Cập nhật)
  const handleLuuPhim = async (values) => {
    try {
      setSubmitting(true);
      if (phimDangSua) {
        const res = await axiosClient.put(`/phim/${phimDangSua.id}`, values);
        message.success(res.data.message || 'Cập nhật phim thành công!');
      } else {
        const res = await axiosClient.post('/phim', values);
        message.success(res.data.message || 'Thêm phim mới thành công!');
      }
      setMoModal(false);
      taiDuLieu();
    } catch (error) {
      message.error(error.response?.data?.message || 'Có lỗi xảy ra khi lưu phim.');
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa hoặc ngừng chiếu phim
  const handleXoaPhim = async (id) => {
    try {
      const res = await axiosClient.delete(`/phim/${id}`);
      message.success(res.data.message);
      taiDuLieu();
    } catch (error) {
      message.error(error.response?.data?.message || 'Không thể xóa phim.');
    }
  };

  const cotBang = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60
    },
    {
      title: 'Tên phim',
      dataIndex: 'ten',
      key: 'ten',
      render: (text) => <strong>{text}</strong>
    },
    {
      title: 'Thể loại',
      dataIndex: 'theLoai',
      key: 'theLoai',
      render: (tl) => tl || <span style={{ color: '#94a3b8' }}>Chưa gắn</span>
    },
    {
      title: 'Thời lượng',
      dataIndex: 'thoiLuong',
      key: 'thoiLuong',
      render: (phut) => `${phut} phút`
    },
    {
      title: 'Độ tuổi',
      dataIndex: 'gioiHanTuoi',
      key: 'gioiHanTuoi',
      render: (tuoi) => <Tag color="orange">{tuoi}</Tag>
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (tt) => {
        if (tt === 'DangChieu') return <Tag color="green">Đang chiếu</Tag>;
        if (tt === 'SapChieu') return <Tag color="blue">Sắp chiếu</Tag>;
        return <Tag color="default">Ngừng chiếu</Tag>;
      }
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 170,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleMoSua(record)}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xóa / Ngừng chiếu phim này?"
            description="Nếu phim đã có suất chiếu, hệ thống sẽ chuyển sang Ngừng chiếu."
            onConfirm={() => handleXoaPhim(record.id)}
            okText="Đồng ý"
            cancelText="Hủy"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16
        }}
      >
        <Title level={3} style={{ margin: 0 }}>
          Quản lý Phim & Thể loại
        </Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleMoThemMoi}
        >
          Thêm phim mới
        </Button>
      </div>

      <Card>
        <Table
          rowKey="id"
          dataSource={danhSachPhim}
          columns={cotBang}
          loading={loading}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 750 }}
        />
      </Card>

      <Modal
        title={phimDangSua ? `Cập nhật phim: ${phimDangSua.ten}` : 'Thêm phim mới'}
        open={moModal}
        onCancel={() => setMoModal(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        okText="Lưu thông tin"
        cancelText="Hủy"
        width={640}
      >
        <Form form={form} layout="vertical" onFinish={handleLuuPhim}>
          <Form.Item
            label="Tên phim"
            name="ten"
            rules={[{ required: true, message: 'Vui lòng nhập tên phim!' }]}
          >
            <Input placeholder="Ví dụ: Mai, Đào Phở và Piano..." />
          </Form.Item>

          <Form.Item label="Thể loại phim" name="theLoaiIds">
            <Select
              mode="multiple"
              placeholder="Chọn một hoặc nhiều thể loại"
              options={danhSachTheLoai.map((tl) => ({
                label: tl.ten,
                value: tl.id
              }))}
            />
          </Form.Item>

          <Space style={{ display: 'flex', flexWrap: 'wrap' }} size="middle">
            <Form.Item
              label="Thời lượng (phút)"
              name="thoiLuong"
              rules={[
                { required: true, message: 'Nhập thời lượng!' },
                { type: 'number', min: 1, message: 'Thời lượng phải > 0!' }
              ]}
            >
              <InputNumber min={1} max={400} placeholder="120" style={{ width: 150 }} />
            </Form.Item>

            <Form.Item label="Giới hạn độ tuổi" name="gioiHanTuoi">
              <Select
                style={{ width: 140 }}
                options={[
                  { label: 'P (Mọi lứa tuổi)', value: 'P' },
                  { label: 'T13 (Trên 13 tuổi)', value: 'T13' },
                  { label: 'T16 (Trên 16 tuổi)', value: 'T16' },
                  { label: 'T18 (Trên 18 tuổi)', value: 'T18' }
                ]}
              />
            </Form.Item>

            <Form.Item label="Ngày khởi chiếu" name="ngayKhoiChieu">
              <Input type="date" style={{ width: 170 }} />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex', flexWrap: 'wrap' }} size="middle">
            <Form.Item label="Đạo diễn" name="daoDien">
              <Input placeholder="Tên đạo diễn" style={{ width: 220 }} />
            </Form.Item>

            <Form.Item label="Ngôn ngữ" name="ngonNgu">
              <Input placeholder="Tiếng Việt / Phụ đề Việt" style={{ width: 220 }} />
            </Form.Item>
          </Space>

          <Form.Item label="Diễn viên chính" name="dienVien">
            <Input placeholder="Danh sách diễn viên..." />
          </Form.Item>

          <Form.Item label="Trạng thái chiếu" name="trangThai">
            <Select
              options={[
                { label: 'Đang chiếu (Hiển thị tab Đang chiếu)', value: 'DangChieu' },
                { label: 'Sắp chiếu (Hiển thị tab Sắp chiếu)', value: 'SapChieu' },
                { label: 'Ngừng chiếu (Ẩn khỏi trang khách hàng)', value: 'NgungChieu' }
              ]}
            />
          </Form.Item>

          <Form.Item label="Mô tả nội dung phim" name="moTa">
            <Input.TextArea rows={3} placeholder="Tóm tắt ngắn gọn nội dung phim..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default MovieManagePage;