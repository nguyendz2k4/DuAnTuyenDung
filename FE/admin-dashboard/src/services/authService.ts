import api from "./apiConfig";
import type { LoginResponse } from "../types/api";

const authService = {
  adminLogin: (userName: string, password: string) => {
    return api.post<LoginResponse>("/api/auth/admin-login", { userName, password });
  },

  getProfile: (userId: string) => {
    return api.get(`/api/profile/${userId}`);
  },
};

export default authService;
