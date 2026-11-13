import api from "./apiConfig";
import type { DashboardStats } from "../types/api";

const dashboardService = {
  getStats: () => {
    return api.get<DashboardStats>("/api/admin/dashboard/stats");
  },

  getMonthlySales: (year?: number) => {
    return api.get("/api/admin/dashboard/monthly-sales", { params: { year } });
  },

  getRecentApplications: (limit = 10) => {
    return api.get("/api/admin/dashboard/recent-applications", { params: { limit } });
  },
};

export default dashboardService;
