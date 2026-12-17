import api from './api';

const jobService = {
  getJobs: (params) => {
    return api.get('/jobs', { params });
  },

  getJobDetail: (id) => {
    return api.get(`/jobs/${id}`);
  },

  getCompanies: () => {
    return api.get('/companies');
  },

  getCategories: () => {
    return api.get('/jobs/categories');
  },

  getPackages: () => {
    return api.get('/packages');
  },

  getMySubscription: () => {
    return api.get('/packages/my-subscription');
  },

  cancelPendingSubscription: (transactionId) => {
    return api.delete(`/packages/my-subscription/pending/${transactionId}`);
  },

  cancelActiveSubscription: () => {
    return api.post('/packages/my-subscription/cancel-active');
  },

  getOrder: (id) => api.get(`/packages/orders/${id}`),

  registerPackage: (data) => {
    return api.post('/packages/register', data);
  },

  createJobPost: (formData) => {
    return api.post('/employer/jobs', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default jobService;
