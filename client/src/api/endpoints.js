import http from './http';

export const authApi = {
  register: (payload) => http.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => http.post('/auth/login', payload).then((r) => r.data),
  me: () => http.get('/auth/me').then((r) => r.data.user),
};

export const readingsApi = {
  list: (params) => http.get('/readings', { params }).then((r) => r.data),
  create: (payload) => http.post('/readings', payload).then((r) => r.data.data),
  update: (id, payload) => http.put(`/readings/${id}`, payload).then((r) => r.data.data),
  remove: (id) => http.delete(`/readings/${id}`),
};

export const reportsApi = {
  get: (type, date) => http.get(`/reports/${type}`, { params: { date } }).then((r) => r.data.data),
};
