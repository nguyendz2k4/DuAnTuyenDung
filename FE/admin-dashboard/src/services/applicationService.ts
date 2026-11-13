import api from "./apiConfig";

const applicationService = {
  getApplications: (employerId: number) => {
    return api.get(`/api/admin/applications`, { params: { employer_id: employerId } });
  },

  updateStatus: (applicationId: number, status: string) => {
    return api.put(`/api/admin/applications/${applicationId}/status`, {
      status,
    });
  },
};

export default applicationService;
