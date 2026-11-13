import api from "./apiConfig";

const userService = {
  getUsers: (includeDeleted = false) => {
    return api.get(`/api/admin/users${includeDeleted ? "?includeDeleted=true" : ""}`);
  },

  restoreUser: (userId: number) => {
    return api.put(`/api/admin/users/${userId}/restore`);
  },

  getUserDetail: (userId: number) => {
    return api.get(`/api/admin/users/${userId}`);
  },

  deleteUser: (userId: number) => {
    return api.delete(`/api/admin/users/${userId}`);
  },

  addUser: (formData: FormData) => {
    return api.post("/api/admin/users/admins", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  approveEmployer: (employerIdOrUserId: number, userId?: number) => {
    const query = userId ? `?userId=${userId}` : "";
    return api.put(`/api/admin/employers/${employerIdOrUserId}/approve${query}`);
  },

  rejectEmployer: (employerIdOrUserId: number, userId?: number) => {
    const query = userId ? `?userId=${userId}` : "";
    return api.put(`/api/admin/employers/${employerIdOrUserId}/reject${query}`);
  },
};

export default userService;
