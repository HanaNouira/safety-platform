import axios from 'axios'

const api = axios.create({
  baseURL: window.location.port === '3000' ? 'http://localhost:9095/api' : '/api',
  headers: { 'Content-Type': 'application/json' }
})

// Attach JWT token to every request
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirect to login on 401 (session expired or force-disconnected)
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      // Don't redirect if already on login page or if it's a logout call
      const isLoginPage = window.location.pathname === '/login'
      const isAuthCall = err.config?.url?.includes('/auth/')
      if (!isLoginPage && !isAuthCall) {
        sessionStorage.removeItem('token')
        sessionStorage.removeItem('user')
        sessionStorage.removeItem('selectedSiteId')
        sessionStorage.removeItem('selectedSiteName')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  resendOtp: (data) => api.post('/auth/resend-otp', data),
  register: (data) => api.post('/auth/register', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
}

// Barriers
export const barrierAPI = {
  getAll: (siteId) => api.get('/barriers', { params: siteId ? { siteId } : {} }),
  getById: (id) => api.get(`/barriers/${id}`),
  getByType: (type) => api.get(`/barriers/type/${type}`),
  create: (data) => api.post('/barriers', data),
  update: (id, data) => api.put(`/barriers/${id}`, data),
  delete: (id) => api.delete(`/barriers/${id}`),
}

// Checklist
export const checklistAPI = {
  getByBarrier: (barrierId) => api.get(`/checklist/barrier/${barrierId}`),
  create: (data) => api.post('/checklist', data),
  update: (id, data) => api.put(`/checklist/${id}`, data),
  toggle: (id) => api.patch(`/checklist/${id}/toggle`),
  delete: (id) => api.delete(`/checklist/${id}`),
}

// Users
export const userAPI = {
  getAll: (siteId) => api.get('/users', { params: siteId ? { siteId } : {} }),
  getById: (id) => api.get(`/users/${id}`),
  getByRole: (role) => api.get(`/users/role/${role}`),
  getPending: (siteId) => api.get('/users/pending', { params: siteId ? { siteId } : {} }),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  changeRole: (id, roleName) => api.patch(`/users/${id}/role?roleName=${roleName}`),
  approve: (id) => api.patch(`/users/${id}/approve`),
  reject: (id) => api.delete(`/users/${id}/reject`),
  unlock: (id) => api.patch(`/users/${id}/unlock`),
  delete: (id) => api.delete(`/users/${id}`),
}

// Roles
export const roleAPI = {
  getAll: () => api.get('/roles'),
  getById: (id) => api.get(`/roles/${id}`),
}

// Audit Log (Super Admin only)
export const auditAPI = {
  getAll: (siteId) => api.get('/audit', { params: siteId ? { siteId } : {} }),
  getByUser: (email) => api.get(`/audit/user/${email}`),
  getByAction: (type) => api.get(`/audit/action/${type}`),
  getByEntity: (type) => api.get(`/audit/entity/${type}`),
}

// AI
export const aiAPI = {
  analyzeBarrier: (barrierId) => api.post(`/ai/analyze/${barrierId}`),
  globalRisk: () => api.get('/ai/global-risk'),
  chat: (data) => api.post('/ai/chat', data),
  getUsage: () => api.get('/ai/usage'),
}

// Cumulative Risk / Swiss Cheese Model
export const cumulativeAPI = {
  importExcel: (formData, siteId) => api.post('/cumulative-risk/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    params: siteId ? { siteId } : {}
  }),
  getSwissCheese: (batchId, siteId, system) => api.get('/cumulative-risk/swiss-cheese', {
    params: { batchId, siteId, system }
  }),
  getHistory: (siteId) => api.get('/cumulative-risk/history', { params: siteId ? { siteId } : {} }),
  getSystems: (siteId) => api.get('/cumulative-risk/systems', { params: siteId ? { siteId } : {} }),
  getSitesSummary: () => api.get('/cumulative-risk/sites-summary'),
  deleteBatch: (batchId) => api.delete(`/cumulative-risk/batch/${batchId}`),
  deleteAll: (siteId) => api.delete('/cumulative-risk/all', { params: siteId ? { siteId } : {} }),
}

// Sites
export const siteAPI = {
  getAll: () => api.get('/sites'),
  getById: (id) => api.get(`/sites/${id}`),
}
