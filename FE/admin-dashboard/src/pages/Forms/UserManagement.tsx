import { useEffect, useState, useCallback } from 'react';
import userService from '../../services/userService';
import { API_BASE_URL } from '../../services/apiConfig';
import { useAuth } from '../../context/AuthContext';

interface UserItem {
  user_id: number;
  full_name: string;
  email: string;
  account_type: string;
  status: number;
  avatar: string | null;
  created_at: string;
  employer_id?: number | null;
  company_name?: string | null;
  employer_approval_status?: string | null;
}

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const isSupportRole = (currentUser?.role || '').toLowerCase() === 'support';
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [showDeleted, setShowDeleted] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await userService.getUsers(showDeleted);
      setUsers(data);
    } catch (error) {
      console.error("Lỗi tải danh sách users:", error);
    } finally {
      setLoading(false);
    }
  }, [showDeleted]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleDeleteUser = async (userId: number) => {
    if (!window.confirm("Bạn có chắc muốn xóa tài khoản này?")) return;

    try {
      await userService.deleteUser(userId);
      if (showDeleted) {
        setUsers(users.map(u => u.user_id === userId ? { ...u, status: -1 } : u));
      } else {
        setUsers(users.filter(u => u.user_id !== userId));
      }
      alert("🗑️ Đã xóa tài khoản!");
    } catch (error) {
      console.error("Lỗi xóa user:", error);
      alert("⚠️ Không thể xóa tài khoản!");
    }
  };

  const handleRestoreUser = async (userId: number) => {
    try {
      await userService.restoreUser(userId);
      setUsers(users.map(u => u.user_id === userId ? { ...u, status: 1 } : u));
      alert("✅ Đã khôi phục tài khoản thành công!");
    } catch (error) {
      console.error("Lỗi khôi phục user:", error);
      alert("⚠️ Không thể khôi phục tài khoản!");
    }
  };

  const handleApproveEmployer = async (userItem: UserItem) => {
    const targetId = userItem.employer_id || userItem.user_id;
    try {
      const { data } = await userService.approveEmployer(targetId, userItem.user_id);
      await fetchUsers();
      alert(data?.message || `✅ Đã duyệt Nhà tuyển dụng cho ${userItem.company_name || userItem.full_name}!`);
    } catch (error: any) {
      console.error("Lỗi duyệt NTD:", error);
      alert(error?.response?.data?.message || "⚠️ Không thể duyệt yêu cầu Nhà tuyển dụng!");
    }
  };

  const handleRejectEmployer = async (userItem: UserItem) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn từ chối yêu cầu Nhà tuyển dụng của ${userItem.company_name || userItem.full_name}?`
      )
    ) {
      return;
    }
    const targetId = userItem.employer_id || userItem.user_id;
    try {
      const { data } = await userService.rejectEmployer(targetId, userItem.user_id);
      await fetchUsers();
      alert(data?.message || `❌ Đã từ chối yêu cầu Nhà tuyển dụng của ${userItem.company_name || userItem.full_name}!`);
    } catch (error: any) {
      console.error("Lỗi từ chối NTD:", error);
      alert(error?.response?.data?.message || "⚠️ Không thể từ chối yêu cầu Nhà tuyển dụng!");
    }
  };

  const resolveAvatarUrl = (userItem: UserItem) => {
    const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(userItem.full_name || 'User')}&background=random`;
    if (!userItem.avatar) return fallback;
    if (userItem.avatar.startsWith('http') || userItem.avatar.startsWith('data:')) {
      return userItem.avatar;
    }
    return `${API_BASE_URL}${userItem.avatar.startsWith('/') ? '' : '/'}${userItem.avatar}`;
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch =
      user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole =
      filterRole === 'all' ||
      (user.account_type || '').toLowerCase() === filterRole.toLowerCase();

    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: string) => {
    const badges: Record<string, { bg: string; text: string; label: string }> = {
      Admin: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Admin' },
      Support: { bg: 'bg-teal-100', text: 'text-teal-800', label: 'Người hỗ trợ' },
      support: { bg: 'bg-teal-100', text: 'text-teal-800', label: 'Người hỗ trợ' },
      Employer: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Nhà tuyển dụng' },
      JobSeeker: { bg: 'bg-green-100', text: 'text-green-800', label: 'Ứng viên' },
    };
    const badge = badges[role] || { bg: 'bg-gray-100', text: 'text-gray-800', label: role };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải danh sách người dùng...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-semibold text-gray-800">
          👥 Quản lý người dùng ({filteredUsers.length})
        </h2>

        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="🔍 Tìm kiếm tên hoặc email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 w-64 focus:ring-2 focus:ring-blue-500 outline-none transition"
          />
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition"
          >
            <option value="all">Tất cả</option>
            <option value="Admin">Admin</option>
            <option value="Support">Người hỗ trợ</option>
            <option value="Employer">Nhà tuyển dụng</option>
            <option value="JobSeeker">Ứng viên</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none px-2">
            <input
              type="checkbox"
              checked={showDeleted}
              onChange={(e) => setShowDeleted(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            Hiện tài khoản đã xóa
          </label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left p-3 text-sm font-medium text-gray-600">User</th>
              <th className="text-left p-3 text-sm font-medium text-gray-600">Email</th>
              <th className="text-left p-3 text-sm font-medium text-gray-600">Vai trò</th>
              <th className="text-left p-3 text-sm font-medium text-gray-600">Trạng thái</th>
              <th className="text-right p-3 text-sm font-medium text-gray-600">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-500">
                  Không tìm thấy người dùng nào
                </td>
              </tr>
            ) : (
              filteredUsers.map((userItem) => (
                <tr key={userItem.user_id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                  <td className="p-3 flex items-center gap-3">
                    <img
                      src={resolveAvatarUrl(userItem)}
                      alt={userItem.full_name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(userItem.full_name || 'User')}&background=random`;
                      }}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <span className="font-medium text-gray-800">{userItem.full_name || 'N/A'}</span>
                  </td>
                  <td className="p-3 text-gray-600">{userItem.email}</td>
                  <td className="p-3">
                    <div className="flex flex-col items-start gap-1">
                      {getRoleBadge(userItem.account_type)}
                      {userItem.employer_approval_status === 'pending' && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          ⏳ Chờ duyệt NTD {userItem.company_name ? `(${userItem.company_name})` : ''}
                        </span>
                      )}
                      {userItem.employer_approval_status === 'approved' && userItem.company_name && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          🏢 {userItem.company_name}
                        </span>
                      )}
                      {userItem.employer_approval_status === 'rejected' && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                          ✕ Đã từ chối NTD {userItem.company_name ? `(${userItem.company_name})` : ''}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${userItem.status === 1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {userItem.status === 1 ? 'Hoạt động' : userItem.status === -1 ? 'Đã xóa' : 'Bị khóa'}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {userItem.employer_approval_status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApproveEmployer(userItem)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                          >
                            ✓ Duyệt NTD
                          </button>
                          <button
                            onClick={() => handleRejectEmployer(userItem)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-medium transition"
                          >
                            Từ chối
                          </button>
                        </>
                      )}
                      {userItem.employer_approval_status === 'rejected' && (
                        <button
                          onClick={() => handleApproveEmployer(userItem)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition"
                        >
                          ✓ Duyệt lại NTD
                        </button>
                      )}
                      {!isSupportRole && (
                        userItem.status === -1 ? (
                          <button
                            onClick={() => handleRestoreUser(userItem.user_id)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium transition"
                          >
                            Khôi phục
                          </button>
                        ) : (
                          <button
                            onClick={() => handleDeleteUser(userItem.user_id)}
                            className="text-red-500 hover:text-red-700 text-sm font-medium transition"
                          >
                            Xóa
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
