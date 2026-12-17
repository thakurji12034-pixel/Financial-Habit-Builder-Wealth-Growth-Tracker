import api from './client';

export const authApi = {
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const userApi = {
  updateProfile: (data) => api.put('/users/profile', data).then((r) => r.data),
  changePassword: (data) => api.put('/users/password', data).then((r) => r.data),
  getIncomeSources: () => api.get('/users/income-sources').then((r) => r.data),
  createIncomeSource: (data) => api.post('/users/income-sources', data).then((r) => r.data),
  updateIncomeSource: (id, data) => api.put(`/users/income-sources/${id}`, data).then((r) => r.data),
  deleteIncomeSource: (id) => api.delete(`/users/income-sources/${id}`).then((r) => r.data),
};

export const dashboardApi = {
  getSummary: () => api.get('/dashboard').then((r) => r.data),
};

export const transactionApi = {
  list: (params) => api.get('/transactions', { params }).then((r) => r.data),
  create: (data) => api.post('/transactions', data).then((r) => r.data),
  update: (id, data) => api.put(`/transactions/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/transactions/${id}`).then((r) => r.data),
  monthlyReport: (month) => api.get('/transactions/report/monthly', { params: { month } }).then((r) => r.data),
  downloadCsv: (params) =>
    api.get('/transactions/report/csv', { params, responseType: 'blob' }).then((r) => r.data),
};

export const habitApi = {
  list: () => api.get('/habits').then((r) => r.data),
  create: (data) => api.post('/habits', data).then((r) => r.data),
  update: (id, data) => api.put(`/habits/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/habits/${id}`).then((r) => r.data),
  complete: (id, data = {}) => api.post(`/habits/${id}/complete`, data).then((r) => r.data),
  insights: () => api.get('/habits/insights').then((r) => r.data),
};

export const goalApi = {
  list: () => api.get('/goals').then((r) => r.data),
  create: (data) => api.post('/goals', data).then((r) => r.data),
  update: (id, data) => api.put(`/goals/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/goals/${id}`).then((r) => r.data),
  contribute: (id, data) => api.post(`/goals/${id}/contribute`, data).then((r) => r.data),
};

export const wealthApi = {
  analytics: () => api.get('/wealth/analytics').then((r) => r.data),
  getAssets: () => api.get('/wealth/assets').then((r) => r.data),
  createAsset: (data) => api.post('/wealth/assets', data).then((r) => r.data),
  updateAsset: (id, data) => api.put(`/wealth/assets/${id}`, data).then((r) => r.data),
  removeAsset: (id) => api.delete(`/wealth/assets/${id}`).then((r) => r.data),
  recordSnapshot: (data = {}) => api.post('/wealth/snapshots', data).then((r) => r.data),
};

export const feedbackApi = {
  create: (data) => api.post('/feedback', data).then((r) => r.data),
  myFeedback: () => api.get('/feedback/my').then((r) => r.data),
};

export const adminApi = {
  kpis: () => api.get('/admin/kpis').then((r) => r.data),
  users: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, status) =>
    api.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  feedback: (params) => api.get('/admin/feedback', { params }).then((r) => r.data),
  updateFeedback: (id, data) => api.patch(`/admin/feedback/${id}`, data).then((r) => r.data),
};
