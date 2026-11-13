import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import authService from "../services/authService";

const AuthContext = createContext(null);

/**
 * Hook để truy cập AuthContext từ bất kỳ component nào
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  }
  return context;
};

/**
 * Provider quản lý toàn bộ trạng thái xác thực
 * - Đọc/ghi localStorage tập trung
 * - Cung cấp login/logout/updateUser cho tất cả components
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      if (!stored) return null;
      const parsed = JSON.parse(stored);
      return {
        ...parsed,
        id: parsed?.id || parsed?.userId || parsed?.user_id || parsed?.Id,
        full_name: parsed?.full_name || parsed?.fullName || parsed?.FullName || parsed?.name,
        email: parsed?.email || parsed?.Email || "",
        avatar: parsed?.avatar || parsed?.Avatar || null,
        role: parsed?.role || parsed?.accountType || parsed?.account_type || parsed?.Role,
        employerApprovalStatus: parsed?.employerApprovalStatus || parsed?.EmployerApprovalStatus || null,
        isProfileCompleted: parsed?.isProfileCompleted ?? parsed?.IsProfileCompleted ?? null,
      };
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("token") || null);

  const isAuthenticated = Boolean(token && user);

  // Đồng bộ giữa các tab trình duyệt khi đăng nhập hoặc nâng cấp role ở tab khác
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === "token") {
        setToken(event.newValue || null);
      } else if (event.key === "user") {
        try {
          if (!event.newValue) {
            setUser(null);
          } else {
            const parsed = JSON.parse(event.newValue);
            setUser({
              ...parsed,
              id: parsed?.id || parsed?.userId || parsed?.user_id || parsed?.Id,
              full_name: parsed?.full_name || parsed?.fullName || parsed?.FullName || parsed?.name,
              email: parsed?.email || parsed?.Email || "",
              avatar: parsed?.avatar || parsed?.Avatar || null,
              role: parsed?.role || parsed?.accountType || parsed?.account_type || parsed?.Role,
            });
          }
        } catch {
          // ignore parse errors
        }
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorageChange);
      return () => window.removeEventListener("storage", handleStorageChange);
    }
    return undefined;
  }, []);

  // Đồng bộ state → localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
  }, [user]);

  /**
   * Đăng nhập - Lưu token và user
   * @param {string} newToken - JWT token từ server
   * @param {object} userData - Thông tin user
   */
  const login = useCallback((newToken, userData) => {
    const normalizedUser = {
      ...userData,
      id: userData?.id || userData?.userId || userData?.user_id || userData?.Id,
      full_name: userData?.full_name || userData?.fullName || userData?.FullName || userData?.name,
      email: userData?.email || userData?.Email || "",
      avatar: userData?.avatar || userData?.Avatar || null,
      role: userData?.role || userData?.accountType || userData?.account_type || userData?.Role,
      employerApprovalStatus: userData?.employerApprovalStatus || userData?.EmployerApprovalStatus || null,
      isProfileCompleted: userData?.isProfileCompleted ?? userData?.IsProfileCompleted ?? null,
    };
    setToken(newToken);
    setUser(normalizedUser);
  }, []);

  // Tự động kiểm tra trạng thái duyệt Nhà tuyển dụng khi user đang ở trạng thái "pending"
  useEffect(() => {
    if (!token || !user || user.employerApprovalStatus !== "pending") return;
    let cancelled = false;
    const syncEmployerStatus = () => {
      authService
        .getEmployerStatus?.()
        ?.then((res) => {
          if (cancelled) return;
          const data = res?.data ?? res;
          if (
            data?.approvalStatus &&
            (data.approvalStatus !== user.employerApprovalStatus ||
              (data.role && data.role !== user.role))
          ) {
            if (data.token) {
              setToken(data.token);
            }
            setUser((prev) =>
              prev
                ? {
                    ...prev,
                    role: data.role || prev.role,
                    employerApprovalStatus: data.approvalStatus,
                    isProfileCompleted: data.isProfileCompleted ?? prev.isProfileCompleted,
                  }
                : prev
            );
          }
        })
        .catch(() => {});
    };

    syncEmployerStatus();
    const intervalId = window.setInterval(syncEmployerStatus, 8000);
    window.addEventListener("focus", syncEmployerStatus);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", syncEmployerStatus);
    };
  }, [token, user?.employerApprovalStatus, user?.role]);

  /**
   * Đăng xuất - Xóa toàn bộ auth state
   */
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  /**
   * Cập nhật thông tin user (ví dụ: đổi avatar, tên)
   */
  const updateUser = useCallback((updatedData) => {
    setUser((prev) => (prev ? { ...prev, ...updatedData } : null));
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    isAuthenticated,
    login,
    logout,
    updateUser,
  }), [user, token, isAuthenticated, login, logout, updateUser]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
