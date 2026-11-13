import api from "./apiConfig";
import type { NotificationResponse } from "../types/api";

const notificationService = {
  getNotifications: (userId: number, limit = 20, unreadOnly = false) => {
    return api.get<NotificationResponse>("/api/notifications", {
      params: { user_id: userId, limit, unread_only: unreadOnly ? 1 : undefined },
    });
  },

  markAsRead: (_userId: number, notificationId: number) => {
    return api.put(`/api/notifications/${notificationId}/read`);
  },

  markAllAsRead: (_userId: number) => {
    return api.put("/api/notifications/read-all");
  },
};

export default notificationService;
