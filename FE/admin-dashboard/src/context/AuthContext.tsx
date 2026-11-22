import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";

import {
  STORAGE_KEYS, TAB_LOGGED_OUT_KEY, SAVED_ACCOUNTS_KEY, getAuthToken,
  clearCurrentTabSession, discardInvalidToken, isTokenExpired, readSavedAccountsFromStorage,
} from "./tabSession";
export { STORAGE_KEYS, TAB_LOGGED_OUT_KEY, SAVED_ACCOUNTS_KEY, getAuthToken, clearCurrentTabSession } from "./tabSession";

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

export interface SavedAccount extends AuthUser {
  token: string;
  lastUsedAt?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  savedAccounts: SavedAccount[];
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  updateUser: (updates: Partial<AuthUser>) => void;
  switchAccount: (account: SavedAccount) => void;
  openAccountInNewTab: (account: SavedAccount) => void;
  removeSavedAccount: (userId: string, role?: string) => void;
}

const writeToStorage = (storage: Storage, token: string, user: AuthUser): void => {
  storage.setItem(STORAGE_KEYS.TOKEN, token);
  storage.setItem(STORAGE_KEYS.USER_ID, String(user.userId));
  storage.setItem(STORAGE_KEYS.ROLE, String(user.role));
  storage.setItem(STORAGE_KEYS.EMAIL, user.email || "");
  storage.setItem(STORAGE_KEYS.FULL_NAME, user.fullName || "");

  if (user.avatar) {
    storage.setItem(STORAGE_KEYS.AVATAR, user.avatar);
  } else {
    storage.removeItem(STORAGE_KEYS.AVATAR);
  }

  if (typeof user.isProfileCompleted === "boolean") {
    storage.setItem(STORAGE_KEYS.IS_PROFILE_COMPLETED, String(user.isProfileCompleted));
  } else {
    storage.removeItem(STORAGE_KEYS.IS_PROFILE_COMPLETED);
  }

  if (user.employerApprovalStatus) {
    storage.setItem(STORAGE_KEYS.EMPLOYER_APPROVAL_STATUS, user.employerApprovalStatus);
  } else {
    storage.removeItem(STORAGE_KEYS.EMPLOYER_APPROVAL_STATUS);
  }
};

const pinSessionToCurrentTab = (token: string, user: AuthUser): void => {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(TAB_LOGGED_OUT_KEY);
    writeToStorage(sessionStorage, token, user);
  } catch {
    // ignore storage errors
  }
};

const upsertSavedAccountInStorage = (token: string, user: AuthUser): SavedAccount[] => {
  if (typeof window === "undefined") return [];
  try {
    const current = readSavedAccountsFromStorage();
    const entry: SavedAccount = {
      ...user,
      token,
      lastUsedAt: new Date().toISOString(),
    };
    const filtered = current.filter(
      (acc) =>
        !(
          String(acc.userId) === String(user.userId) &&
          String(acc.role).toLowerCase() === String(user.role).toLowerCase()
        ) &&
        !(
          user.email &&
          acc.email &&
          acc.email.toLowerCase() === user.email.toLowerCase()
        )
    );
    const updated = [entry, ...filtered].slice(0, 10);
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
};

// New links carry the handoff in the fragment. Accept previously issued query links too.
const consumeSsoHandoffIfPresent = (): void => {
  const url = new URL(window.location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const fromFragment = fragment.has("sso_token") || fragment.has("sso_user");
  const params = fromFragment ? fragment : url.searchParams;
  const token = params.get("sso_token") ?? params.get("token");
  const raw = params.get("sso_user") ?? params.get("user");
  if (token === null && raw === null) return;

  for (const key of ["sso_token", "sso_user", "token", "user"]) params.delete(key);
  if (fromFragment) url.hash = params.toString();
  window.history.replaceState(window.history.state, "", url);

  // An incomplete handoff must not open the previous dashboard account.
  clearCurrentTabSession();
  if (!token || !raw) return;
  if (isTokenExpired(token)) {
    discardInvalidToken(token);
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    const userId = parsed?.id || parsed?.userId || parsed?.user_id || parsed?.Id;
    const role = parsed?.role || parsed?.account_type || parsed?.accountType || parsed?.Role;
    if (!userId || !["admin", "support", "employer"].includes(String(role).toLowerCase())) return;
    const user: AuthUser = {
      userId: String(userId),
      role: String(role),
      fullName: parsed.full_name || parsed.fullName || parsed.FullName || parsed.name || "Nhà tuyển dụng",
      email: parsed.email || parsed.Email || "",
      avatar: parsed.avatar || parsed.Avatar || undefined,
      isProfileCompleted: parsed.isProfileCompleted ?? parsed.is_profile_completed ?? parsed.IsProfileCompleted,
      employerApprovalStatus: parsed.employerApprovalStatus ?? parsed.employer_approval_status ?? parsed.EmployerApprovalStatus,
    };
    pinSessionToCurrentTab(token, user);
    writeToStorage(localStorage, token, user);
    upsertSavedAccountInStorage(token, user);
  } catch {
    // Invalid or unreadable handoff leaves this tab at sign-in.
  }
};

const readUserFromStorageObject = (
  storage: Storage
): { user: AuthUser; token: string } | null => {
  const token = storage.getItem(STORAGE_KEYS.TOKEN);
  const userId = storage.getItem(STORAGE_KEYS.USER_ID);
  const role = storage.getItem(STORAGE_KEYS.ROLE);

  if (token && isTokenExpired(token)) {
    clearCurrentTabSession();
    discardInvalidToken(token);
    return null;
  }

  if (!token || !userId || !role) {
    if (storage === sessionStorage && (token || userId || role)) clearCurrentTabSession();
    return null;
  }

  const completedStr = storage.getItem(STORAGE_KEYS.IS_PROFILE_COMPLETED);
  const approvalStr = storage.getItem(STORAGE_KEYS.EMPLOYER_APPROVAL_STATUS);

  return {
    token,
    user: {
      userId,
      fullName: storage.getItem(STORAGE_KEYS.FULL_NAME) || "Guest",
      email: storage.getItem(STORAGE_KEYS.EMAIL) || "",
      role,
      avatar: storage.getItem(STORAGE_KEYS.AVATAR) || undefined,
      employerApprovalStatus: approvalStr || undefined,
      isProfileCompleted:
        completedStr !== null ? completedStr === "true" : undefined,
    },
  };
};

/**
 * Đọc user info ưu tiên từ sessionStorage của tab hiện tại.
 * Nếu tab chưa có session và chưa chủ động logout, tự động sao chép (pin) từ localStorage sang sessionStorage.
 */
const loadUserFromStorage = (): { user: AuthUser | null; token: string | null } => {
  if (typeof window === "undefined") return { user: null, token: null };

  // 1. Kiểm tra SSO URL trước tiên
  consumeSsoHandoffIfPresent();

  // 2. Nếu sessionStorage của tab hiện tại đã có đủ thông tin -> dùng luôn của tab này
  const sessionAuth = readUserFromStorageObject(sessionStorage);
  if (sessionAuth) {
    return sessionAuth;
  }

  // 3. Nếu tab hiện tại vừa bấm Đăng xuất -> giữ trạng thái đăng xuất trên tab này
  if (sessionStorage.getItem(TAB_LOGGED_OUT_KEY) === "1") {
    return { user: null, token: null };
  }

  // 4. Nếu là tab mới mở và localStorage có tài khoản mặc định -> sao chép (pin) ngay sang sessionStorage của tab này
  const localAuth = readUserFromStorageObject(localStorage);
  if (localAuth) {
    pinSessionToCurrentTab(localAuth.token, localAuth.user);
    upsertSavedAccountInStorage(localAuth.token, localAuth.user);
    return localAuth;
  }

  return { user: null, token: null };
};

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
// Provider
// =============================================

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initialAuth = useMemo(() => loadUserFromStorage(), []);
  const [user, setUser] = useState<AuthUser | null>(initialAuth.user);
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() =>
    readSavedAccountsFromStorage()
  );

  // Đồng bộ danh sách tài khoản đã lưu khi tab khác đăng nhập thêm tài khoản mới
  // (TUYỆT ĐỐI KHÔNG ghi đè user/token của tab hiện tại)
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SAVED_ACCOUNTS_KEY || event.key === null) {
        setSavedAccounts(readSavedAccountsFromStorage());
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  /**
   * Lưu session sau khi đăng nhập thành công trên tab hiện tại
   */
  const login = useCallback((newToken: string, newUser: AuthUser) => {
    pinSessionToCurrentTab(newToken, newUser);
    writeToStorage(localStorage, newToken, newUser);
    const updatedAccounts = upsertSavedAccountInStorage(newToken, newUser);

    setToken(newToken);
    setUser(newUser);
    setSavedAccounts(updatedAccounts);
  }, []);

  /**
   * Xóa session CHỈ trên tab hiện tại khi đăng xuất
   */
  const logout = useCallback(() => {
    clearCurrentTabSession();
    setToken(null);
    setUser(null);
  }, []);

  /**
   * Chuyển nhanh tab hiện tại sang một tài khoản đã lưu
   */
  const switchAccount = useCallback((account: SavedAccount) => {
    const nextUser: AuthUser = {
      userId: account.userId,
      fullName: account.fullName,
      email: account.email,
      role: account.role,
      avatar: account.avatar,
      employerApprovalStatus: account.employerApprovalStatus,
      isProfileCompleted: account.isProfileCompleted,
    };
    pinSessionToCurrentTab(account.token, nextUser);
    writeToStorage(localStorage, account.token, nextUser);
    const updatedAccounts = upsertSavedAccountInStorage(account.token, nextUser);

    setToken(account.token);
    setUser(nextUser);
    setSavedAccounts(updatedAccounts);
  }, []);

  /**
   * Mở một tài khoản đã lưu trong tab trình duyệt mới hoàn toàn độc lập
   */
  const openAccountInNewTab = useCallback((account: SavedAccount) => {
    if (typeof window === "undefined") return;
    const ssoPayload = JSON.stringify({
      userId: account.userId,
      fullName: account.fullName,
      email: account.email,
      role: account.role,
      avatar: account.avatar,
      employerApprovalStatus: account.employerApprovalStatus,
      isProfileCompleted: account.isProfileCompleted,
    });
    const url = `${window.location.origin}/#sso_token=${encodeURIComponent(
      account.token
    )}&sso_user=${encodeURIComponent(ssoPayload)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  /**
   * Xóa một tài khoản khỏi danh sách chuyển nhanh
   */
  const removeSavedAccount = useCallback((userId: string, role?: string) => {
    if (typeof window === "undefined") return;
    try {
      const current = readSavedAccountsFromStorage();
      const updated = current.filter((acc) => {
        if (role) {
          return !(
            String(acc.userId) === String(userId) &&
            String(acc.role).toLowerCase() === String(role).toLowerCase()
          );
        }
        return String(acc.userId) !== String(userId);
      });
      localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(updated));
      setSavedAccounts(updated);
    } catch {
      // ignore
    }
  }, []);

  /**
   * Cập nhật thông tin user trên tab hiện tại (ví dụ sau khi edit profile)
   */
  const updateUser = useCallback(
    (updates: Partial<AuthUser>) => {
      if (!user || !token || getAuthToken() !== token) return;
      const updated = { ...user, ...updates };
      writeToStorage(sessionStorage, token, updated);
      setUser(updated);
      if (localStorage.getItem(STORAGE_KEYS.TOKEN) === token) {
        writeToStorage(localStorage, token, updated);
      }
      if (readSavedAccountsFromStorage().some(account => account.token === token)) {
        setSavedAccounts(upsertSavedAccountInStorage(token, updated));
      }
    },
    [user, token]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token && !!user,
      savedAccounts,
      login,
      logout,
      updateUser,
      switchAccount,
      openAccountInNewTab,
      removeSavedAccount,
    }),
    [
      user,
      token,
      savedAccounts,
      login,
      logout,
      updateUser,
      switchAccount,
      openAccountInNewTab,
      removeSavedAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
