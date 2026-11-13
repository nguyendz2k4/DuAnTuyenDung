import api from './api';

const authService = {
  login: (userName, password) => {
    return api.post('/auth/login', {
      userName,
      password,
      rememberMe: false,
    });
  },

  register: (data) => {
    return api.post('/auth/register', {
      fullName: data.fullName,
      email: data.email,
      userName: data.userName,
      password: data.password,
      accountType: data.accountType || 'JobSeeker',
    });
  },

  registerEmployer: (data) => {
    return api.post('/auth/register-employer', {
      email: data.email,
      password: data.password,
      confirmPassword: data.confirmPassword,
      fullName: data.fullName,
      gender: data.gender,
      phone: data.phone,
      companyName: data.companyName,
      workLocation: data.workLocation,
      ward: data.ward,
      agreeTerms: Boolean(data.agreeTerms),
      agreeMarketing: Boolean(data.agreeMarketing),
      agreeAccuracy: Boolean(data.agreeAccuracy),
    });
  },

  submitEmployerInquiry: (data) => {
    return api.post('/employer/inquiries', {
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      province: data.province,
      inquiryType: data.inquiryType,
      note: data.note || '',
    });
  },

  getGoogleLoginUrl: () => {
    return `${api.defaults.baseURL}/auth/google-login`;
  },

  getFacebookLoginUrl: () => {
    return `${api.defaults.baseURL}/auth/facebook-login`;
  },

  getEmployerStatus: () => {
    return api.get('/employer/my-status');
  },
};

export default authService;
