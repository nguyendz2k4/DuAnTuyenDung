import api, { API_HOST } from './api';

const applicationService = {
  applyJob: (formData) => {
    return api.post('/applications', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getAppliedJobs: (params) => {
    return api.get('/applications', { params });
  },

  getEmployerApplications: (employerId) => {
    return api.get(`${API_HOST}/api/admin/applications`, { params: { employer_id: employerId } });
  },

  updateEmployerApplicationStatus: (applicationId, status) => {
    return api.put(`${API_HOST}/api/admin/applications/${applicationId}/status`, { status });
  },
};

export default applicationService;
