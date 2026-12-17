import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import authService from "../services/authService";

import {
  TAB_LOGGED_OUT_KEY, SAVED_ACCOUNTS_KEY, clearCurrentTabSession,
  discardInvalidToken, isTokenExpired, readSavedAccounts,
} from "./tabSession";

export { TAB_LOGGED_OUT_KEY, SAVED_ACCOUNTS_KEY, getTabAuthToken, getTabAuthUserRaw, readSavedAccounts } from "./tabSession";

const AuthContext = createContext(null);

export const normalizeUserObject = (parsed) => {
  if (!parsed || typeof parsed !== "object") return null;
  return {
    ...parsed,
    id: parsed?.id || parsed?.userId || parsed?.user_id || parsed?.Id,
    full_name: parsed?.full_name || parsed?.fullName || parsed?.FullName || parsed?.name,
    email: parsed?.email || parsed?.Email || "",
    avatar: parsed?.avatar || parsed?.Avatar || null,
    role: parsed?.role || parsed?.accountType || parsed?.account_type || parsed?.Role,
    employerApprovalStatus:
      parsed?.employerApprovalStatus || parsed?.EmployerApprovalStatus || null,
    isProfileCompleted: parsed?.isProfileCompleted ?? parsed?.IsProfileCompleted ?? null,
  };
};

const getAccountKey = (userObj) => {
  if (!userObj || typeof userObj !== "object") return "";
  const idPart = userObj.id || userObj.userId || userObj.user_id || userObj.Id || "";
  const emailPart = (userObj.email || userObj.Email || "").toString().trim().toLowerCase();
  if (idPart && emailPart) return `${idPart}:${emailPart}`;
  if (emailPart) return `email:${emailPart}`;
  if (idPart) return `id:${idPart}`;
  return (userObj.full_name || userObj.fullName || "").toString().trim().toLowerCase();
};

const upsertSavedAccount = (tokenValue, userObj) => {
  if (typeof window === "undefined" || !tokenValue || !userObj) {
    return readSavedAccounts();
  }
  try {
    const normalized = normalizeUserObject(userObj);
    if (!normalized) return readSavedAccounts();
    const key = getAccountKey(normalized);
    if (!key) return readSavedAccounts();

    const current = readSavedAccounts();
    const entry = {
      key,
      id: normalized.id || null,
      full_name: normalized.full_name || normalized.email || "Tài khoản TopJob",
      email: normalized.email || "",
      avatar: normalized.avatar || null,
      role: normalized.role || "JobSeeker",
      employerApprovalStatus: normalized.employerApprovalStatus || null,
      isProfileCompleted: normalized.isProfileCompleted ?? null,
      token: tokenValue,
      user: normalized,
      updatedAt: new Date().toISOString(),
    };

    const filtered = current.filter((item) => {
      const itemKey = item?.key || getAccountKey(item?.user || item);
      return itemKey && itemKey !== key;
    });

    const next = [entry, ...filtered].slice(0, 8);
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return readSavedAccounts();
  }
};

const removeSavedAccountStorage = (accountOrKey) => {
  if (typeof window === "undefined") return [];
  try {
    const targetKey =
      typeof accountOrKey === "string"
        ? accountOrKey
        : accountOrKey?.key || getAccountKey(accountOrKey?.user || accountOrKey);
    const current = readSavedAccounts();
    const next = current.filter((item) => {
      const itemKey = item?.key || getAccountKey(item?.user || item);
      return itemKey !== targetKey;
    });
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return readSavedAccounts();
  }
};

const loadInitialTabSession = () => {
  if (typeof window === "undefined") {
    return { token: null, user: null };
  }
  try {
    const tabToken = sessionStorage.getItem("token");
    if (!tabToken && sessionStorage.getItem(TAB_LOGGED_OUT_KEY) === "1") {
      return { token: null, user: null };
    }
    const storage = tabToken ? sessionStorage : localStorage;
    const token = storage.getItem("token");
    if (token && isTokenExpired(token)) {
      clearCurrentTabSession();
      discardInvalidToken(token);
    } else if (token) {
      const user = normalizeUserObject(JSON.parse(storage.getItem("user")));
      if (user) {
        sessionStorage.setItem("token", token);
        sessionStorage.setItem("user", JSON.stringify(user));
        if (!tabToken && !readSavedAccounts().some(account => account.key === getAccountKey(user))) {
          upsertSavedAccount(token, user);
        }
        return { token, user };
      }
      clearCurrentTabSession();
    }
  } catch {
    clearCurrentTabSession();
  }
  return { token: null, user: null };
};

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
 * Provider quản lý toàn bộ trạng thái xác thực độc lập theo từng Tab (Per-Tab Session)
 * - Sử dụng sessionStorage làm bộ nhớ chính cho từng tab
 * - Không tự động ghi đè hoặc đăng xuất tab hiện tại khi tab khác thay đổi localStorage
 * - Hỗ trợ chuyển nhanh tài khoản giống Facebook Web qua savedAccounts & switchAccount
 */
export const AuthProvider = ({ children }) => {
  const [initialSession] = useState(loadInitialTabSession);
  const [user, setUser] = useState(initialSession.user);
  const [token, setToken] = useState(initialSession.token);
  const [savedAccounts, setSavedAccounts] = useState(() => readSavedAccounts());

  const isAuthenticated = Boolean(token && user);

  // Chỉ lắng nghe cập nhật danh sách tài khoản chuyển nhanh (KHÔNG ghi đè token/user của tab hiện tại)
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === SAVED_ACCOUNTS_KEY) {
        setSavedAccounts(readSavedAccounts());
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorageChange);
      return () => window.removeEventListener("storage", handleStorageChange);
    }
    return undefined;
  }, []);

  const saveSession = useCallback((nextToken, nextUser, previousToken) => {
    const serialized = JSON.stringify(nextUser);
    sessionStorage.removeItem(TAB_LOGGED_OUT_KEY);
    sessionStorage.setItem("token", nextToken);
    sessionStorage.setItem("user", serialized);
    setToken(nextToken);
    setUser(nextUser);
    if (!previousToken || localStorage.getItem("token") === previousToken) {
      localStorage.setItem("token", nextToken);
      localStorage.setItem("user", serialized);
    }
    if (!previousToken || readSavedAccounts().some(account => account.token === previousToken)) {
      setSavedAccounts(upsertSavedAccount(nextToken, nextUser));
    }
  }, []);

  const login = useCallback((newToken, userData) => {
    const normalized = normalizeUserObject(userData);
    if (newToken && normalized) saveSession(newToken, normalized);
  }, [saveSession]);

  // Đăng ký ở tab khác có thể khiến tab này vẫn lưu vai trò ứng viên, chưa có cả trạng thái pending.
  useEffect(() => {
    if (!token || !user || ["employer", "admin", "support"].includes(String(user.role).toLowerCase())) return;
    let cancelled = false;
    let inFlight = false;
    const syncEmployerStatus = async () => {
      if (inFlight || sessionStorage.getItem("token") !== token) return;
      inFlight = true;
      try {
        const res = await authService.getEmployerStatus?.();
        const data = res?.data ?? res;
        if (cancelled || !data || sessionStorage.getItem("token") !== token) return;

        const role = data.role || user.role;
        const status = data.approvalStatus === undefined ? user.employerApprovalStatus : data.approvalStatus;
        // API cấp token mới mỗi lần kiểm tra. Chỉ thay phiên khi quyền hoặc trạng thái thay đổi.
        if (role === user.role && status === user.employerApprovalStatus) return;
        saveSession(data.token || token, {
          ...user,
          role,
          employerApprovalStatus: status,
          isProfileCompleted: data.isProfileCompleted ?? user.isProfileCompleted,
        }, token);
      } catch {
        // Giữ phiên hiện tại khi mất kết nối, thử lại lúc quay về tab.
      } finally {
        inFlight = false;
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") syncEmployerStatus();
    };

    syncEmployerStatus();
    const intervalId = user.employerApprovalStatus === "pending"
      ? window.setInterval(syncEmployerStatus, 8000)
      : null;
    window.addEventListener("focus", syncEmployerStatus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      cancelled = true;
      if (intervalId !== null) window.clearInterval(intervalId);
      window.removeEventListener("focus", syncEmployerStatus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [token, user, saveSession]);

  /**
   * Đăng xuất chỉ trên tab hiện tại - KHÔNG xóa phiên của các tab khác
   */
  const logout = useCallback(() => {
    try {
      clearCurrentTabSession();
    } catch {
      // ignore storage errors
    }
    setToken(null);
    setUser(null);
  }, []);

  /**
   * Chuyển nhanh sang một tài khoản đã lưu ngay trên tab hiện tại
   */
  const switchAccount = useCallback(
    (account) => {
      if (!account || !account.token) return false;
      const userPayload = account.user || account;
      login(account.token, userPayload);
      return true;
    },
    [login]
  );

  /**
   * Xóa một tài khoản khỏi danh sách lưu chuyển nhanh
   */
  const removeSavedAccount = useCallback((accountOrKey) => {
    setSavedAccounts(removeSavedAccountStorage(accountOrKey));
  }, []);

  /**
   * Cập nhật thông tin user trên tab hiện tại (ví dụ: đổi avatar, tên)
   */
  const updateUser = useCallback((updatedData) => {
    if (user && token && sessionStorage.getItem("token") === token) {
      saveSession(token, { ...user, ...updatedData }, token);
    }
  }, [user, token, saveSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      login,
      logout,
      updateUser,
      savedAccounts,
      switchAccount,
      removeSavedAccount,
    }),
    [
      user,
      token,
      isAuthenticated,
      login,
      logout,
      updateUser,
      savedAccounts,
      switchAccount,
      removeSavedAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
