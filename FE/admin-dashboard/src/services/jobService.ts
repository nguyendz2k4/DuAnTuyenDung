import api from "./apiConfig";

const jobService = {
  getEmployers: () => api.get("/api/admin/employers"),

  getCategories: () => {
    return api.get("/api/jobs/categories");
  },

  getJobPosts: () => {
    return api.get("/api/admin/job-posts");
  },

  createJobPost: (formData: FormData) => {
    return api.post("/api/admin/job-posts", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  removeViolatingPost: (jobId: number, reason: string) => {
    return api.put(`/api/admin/job-posts/${jobId}/remove`, { reason });
  },

  remindEmployer: (jobId: number, reason: string) => {
    return api.post(`/api/admin/job-posts/${jobId}/remind`, { reason });
  },

  restoreJobPost: (jobId: number) => {
    return api.put(`/api/admin/job-posts/${jobId}/restore`);
  },
};

export default jobService;
