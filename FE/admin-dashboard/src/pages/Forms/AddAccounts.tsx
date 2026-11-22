import React, { useState } from 'react';
import PageMeta from '../../components/common/PageMeta';
import ComponentCard from '../../components/common/ComponentCard';
import Button from '../../components/ui/button/Button';
import userService from '../../services/userService';

const AddAccounts = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        role: 'Support',
    });

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            const data = new FormData();
            data.append('username', formData.username);
            data.append('email', formData.email);
            data.append('password', formData.password);
            data.append('role', formData.role);
            const response = await userService.addUser(data);
            const result = response.data;

            if (result.status === 'success' || response.status === 201) {
                setMessage({ type: 'success', text: result.message || 'Tạo tài khoản thành công!' });

                // Reset form sau khi thành công
                setFormData({
                    username: '',
                    email: '',
                    password: '',
                    role: 'Support',
                });

            } else {
                setMessage({ type: 'error', text: result.message });
            }
        } catch (error: any) {
            const errMsg = error?.response?.data?.message || 'Lỗi kết nối đến server!';
            setMessage({ type: 'error', text: errMsg });
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <PageMeta title="Thêm tài khoản nội bộ" description="Trang thêm tài khoản Người hỗ trợ hoặc Quản trị viên vào hệ thống" />

            <div className="p-6 max-w-4xl mx-auto">
                <ComponentCard
                    title="Thêm mới tài khoản nội bộ"
                    desc="Cấp quyền tài khoản Người hỗ trợ (Support) hoặc Quản trị viên hệ thống (Admin)."
                >
                    {/* Hiển thị thông báo */}
                    {message.text && (
                        <div className={`p-4 mb-4 rounded-lg ${message.type === 'success'
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-red-100 text-red-700 border border-red-200'
                            }`}>
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                        {/* PHẦN 1: THÔNG TIN ĐĂNG NHẬP & VAI TRÒ */}
                        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
                            <h3 className="text-md font-semibold text-gray-800 mb-4 border-l-4 border-emerald-600 pl-2">
                                1. Thông tin tài khoản & Phân quyền
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Họ và tên</label>
                                    <input
                                        type="text"
                                        name="username"
                                        value={formData.username}
                                        onChange={handleChange}
                                        placeholder="Nguyễn Văn A"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Email công việc</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="support@topjob.vn"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Mật khẩu khởi tạo</label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="••••••••"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Vai trò hệ thống (Role)</label>
                                    <select
                                        name="role"
                                        value={formData.role}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium text-gray-800"
                                    >
                                        <option value="Support">
                                            Người hỗ trợ (Chuyên viên Vận hành, Nội dung & CSKH)
                                        </option>
                                        <option value="Admin">
                                            Quản trị viên hệ thống (Toàn quyền cấu hình & gói dịch vụ)
                                        </option>
                                    </select>
                                </div>
                            </div>

                            {/* Hộp giải thích phạm vi quyền hạn */}
                            <div className="mt-5 p-4 rounded-lg bg-white border border-gray-200 text-sm text-gray-600">
                                {formData.role === 'Support' ? (
                                    <div>
                                        <p className="font-semibold text-teal-700 mb-1">
                                            🛡️ Quyền hạn của Người hỗ trợ (Support):
                                        </p>
                                        <ul className="list-disc list-inside space-y-1 text-gray-600">
                                            <li>Soạn thảo, xuất bản và gắn nhãn nổi bật cho bài viết <strong>Cẩm nang nghề nghiệp & Thị trường tuyển dụng</strong>.</li>
                                            <li>Tiếp nhận <strong>Chat Hỗ trợ trực tuyến (Realtime)</strong> chuyển tiếp từ Trợ lý AI và phản hồi <strong>Góp ý</strong> của ứng viên/NTD.</li>
                                            <li>Kiểm duyệt bài đăng tuyển dụng, gửi nhắc nhở NTD và phê duyệt hồ sơ đăng ký Nhà tuyển dụng.</li>
                                            <li><em>Không có quyền xóa tài khoản người dùng hoặc thay đổi cấu hình giá 4 gói dịch vụ.</em></li>
                                        </ul>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="font-semibold text-purple-700 mb-1">
                                            👑 Quyền hạn của Quản trị viên hệ thống (Admin):
                                        </p>
                                        <ul className="list-disc list-inside space-y-1 text-gray-600">
                                            <li>Toàn quyền quản lý hệ thống, bao gồm tất cả chức năng của Người hỗ trợ.</li>
                                            <li>Quản lý cấu hình & bảng giá 4 gói dịch vụ (Standard, Plus, Pro, Ultra) và phê duyệt đơn đăng ký gói.</li>
                                            <li>Tạo tài khoản nội bộ mới, khóa/xóa hoặc khôi phục tài khoản người dùng.</li>
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* NÚT BẤM */}
                        <div className="flex items-center gap-4 pt-4">
                            <Button
                                variant="primary"
                                className="px-8 py-2"
                                disabled={loading}
                            >
                                {loading ? 'Đang xử lý...' : `Lưu tài khoản ${formData.role === 'Support' ? 'Người hỗ trợ' : 'Admin'}`}
                            </Button>
                            <Button variant="outline" onClick={() => window.history.back()}>Hủy bỏ</Button>
                        </div>
                    </form>
                </ComponentCard>
            </div>
        </>
    );
};

export default AddAccounts;
