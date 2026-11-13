import React, { createContext, useContext, useState, useCallback, useMemo } from "react";

// =============================================
// Auth Types
// =============================================

export interface AuthUser {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  avatar?: string;
  employerApprovalStatus?: string | null;
  isProfileCompleted?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  updateUser: (updates: Partial<AuthUser>) => void;
}

// =============================================
// Context
// =============================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Hook để truy cập AuthContext từ bất kỳ component nào
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

// =============================================
// Storage Keys — Giữ đồng nhất với SignIn hiện tại
// =============================================

const STORAGE_KEYS = {
  TOKEN: "token",
  USER_ID: "userId",
  ROLE: "role",
  EMAIL: "email",
  FULL_NAME: "fullName",
  AVATAR: "avatar",
  IS_PROFILE_COMPLETED: "isProfileCompleted",
} as const;

/**
 * Kiểm tra SSO handoff từ job-finder (?sso_token=...&sso_user=...)
 * Nếu có, lưu vào localStorage và làm sạch URL ngay lập tức
 */
const consumeSsoHandoffIfPresent = (): void => {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const ssoToken = params.get("sso_token") || params.get("token");
    const ssoUserRaw = params.get("sso_user") || params.get("user");

    if (ssoToken && ssoUserRaw) {
      const parsed = JSON.parse(ssoUserRaw);
      const userId = String(parsed?.id || parsed?.userId || parsed?.user_id || parsed?.Id || "");
      const role = String(parsed?.role || parsed?.account_type || parsed?.Role || "");
      const fullName = String(
        parsed?.full_name || parsed?.fullName || parsed?.FullName || parsed?.name || "Nhà tuyển dụng"
      );
      const email = String(parsed?.email || parsed?.Email || "");
      const avatar = parsed?.avatar || parsed?.Avatar || "";
      const isProfileCompleted =
        parsed?.isProfileCompleted ?? parsed?.is_profile_completed ?? undefined;

      if (userId && role) {
        localStorage.setItem(STORAGE_KEYS.TOKEN, ssoToken);
        localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
        localStorage.setItem(STORAGE_KEYS.ROLE, role);
        localStorage.setItem(STORAGE_KEYS.EMAIL, email);
        localStorage.setItem(STORAGE_KEYS.FULL_NAME, fullName);
        if (avatar) localStorage.setItem(STORAGE_KEYS.AVATAR, String(avatar));
        if (typeof isProfileCompleted === "boolean") {
          localStorage.setItem(STORAGE_KEYS.IS_PROFILE_COMPLETED, String(isProfileCompleted));
        }
      }

      params.delete("sso_token");
      params.delete("sso_user");
      params.delete("token");
      params.delete("user");
      const cleanSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ""}${window.location.hash}`;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  } catch {
    // ignore malformed SSO query
  }
};

/**
 * Đọc user info từ localStorage (chạy đồng bộ khi khởi tạo state)
 */
const loadUserFromStorage = (): { user: AuthUser | null; token: string | null } => {
  consumeSsoHandoffIfPresent();

  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  const userId = localStorage.getItem(STORAGE_KEYS.USER_ID);
  const role = localStorage.getItem(STORAGE_KEYS.ROLE);

  if (!token || !userId || !role) {
    return { user: null, token: null };
  }

  const completedStr = localStorage.getItem(STORAGE_KEYS.IS_PROFILE_COMPLETED);

  return {
    token,
    user: {
      userId,
      fullName: localStorage.getItem(STORAGE_KEYS.FULL_NAME) || "Guest",
      email: localStorage.getItem(STORAGE_KEYS.EMAIL) || "",
      role,
      avatar: localStorage.getItem(STORAGE_KEYS.AVATAR) || undefined,
      isProfileCompleted: completedStr !== null ? completedStr === "true" : undefined,
    },
  };
};

// =============================================
// Provider
// =============================================

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialAuth = useMemo(() => loadUserFromStorage(), []);
  const [user, setUser] = useState<AuthUser | null>(initialAuth.user);
  const [token, setToken] = useState<string | null>(initialAuth.token);

  /**
   * Lưu session sau khi đăng nhập thành công
   */
  const login = useCallback((newToken: string, newUser: AuthUser) => {
    localStorage.setItem(STORAGE_KEYS.TOKEN, newToken);
    localStorage.setItem(STORAGE_KEYS.USER_ID, newUser.userId);
    localStorage.setItem(STORAGE_KEYS.ROLE, newUser.role);
    localStorage.setItem(STORAGE_KEYS.EMAIL, newUser.email);
    localStorage.setItem(STORAGE_KEYS.FULL_NAME, newUser.fullName);
    if (newUser.avatar) {
      localStorage.setItem(STORAGE_KEYS.AVATAR, newUser.avatar);
    }
    if (typeof newUser.isProfileCompleted === "boolean") {
      localStorage.setItem(STORAGE_KEYS.IS_PROFILE_COMPLETED, String(newUser.isProfileCompleted));
    }

    setToken(newToken);
    setUser(newUser);
  }, []);

  /**
   * Xóa session khi đăng xuất
   */
  const logout = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    setToken(null);
    setUser(null);
  }, []);

  /**
   * Cập nhật thông tin user (ví dụ sau khi edit profile)
   */
  const updateUser = useCallback((updates: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };

      if (updates.fullName) localStorage.setItem(STORAGE_KEYS.FULL_NAME, updates.fullName);
      if (updates.email) localStorage.setItem(STORAGE_KEYS.EMAIL, updates.email);
      if (updates.role) localStorage.setItem(STORAGE_KEYS.ROLE, updates.role);
      if (typeof updates.isProfileCompleted === "boolean") {
        localStorage.setItem(STORAGE_KEYS.IS_PROFILE_COMPLETED, String(updates.isProfileCompleted));
      }

      return updated;
    });
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    isAuthenticated: !!token && !!user,
    login,
    logout,
    updateUser,
  }), [user, token, login, logout, updateUser]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
