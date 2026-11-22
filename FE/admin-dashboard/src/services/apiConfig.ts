import axios from "axios";
import { clearCurrentTabSession, discardInvalidToken, getAuthToken } from "../context/tabSession";

export { getAuthToken as getTabAuthToken } from "../context/tabSession";

// =============================================
// API Configuration — Centralized (Per-Tab Session)
// =============================================

/**
 * Base URL cho .NET Backend API
 * Tất cả service files sẽ import từ đây thay vì hardcode URL
 */
export const API_BASE_URL = "https://localhost:7099";

/**
 * Axios instance với cấu hình mặc định:
 * - BaseURL trỏ đến .NET Backend
 * - Tự động gắn JWT token của tab hiện tại vào header
 * - Tự động clear sessionStorage của tab hiện tại và redirect về /signin khi token hết hạn (401)
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ── Request Interceptor: Gắn token của tab hiện tại vào mọi request ──
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor: Xử lý 401 Unauthorized (chỉ clear sessionStorage của tab hiện tại) ──
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = getAuthToken();
    if (error.response?.status === 401 && error.config?.url !== "/api/auth/admin-login" &&
        token && error.config?.headers?.Authorization === `Bearer ${token}`) {
      clearCurrentTabSession();
      discardInvalidToken(token);
      window.location.replace("/signin");
    }
    return Promise.reject(error);
  }
);

export default api;
