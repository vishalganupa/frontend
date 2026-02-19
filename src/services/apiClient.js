import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor with better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract error message safely
    if (error.response?.data) {
      const data = error.response.data;
      
      // Handle Pydantic validation errors
      if (Array.isArray(data.detail)) {
        const messages = data.detail.map(e => {
          if (typeof e === 'string') return e;
          if (e.msg) return `${e.loc?.join(' → ') || 'Field'}: ${e.msg}`;
          return JSON.stringify(e);
        });
        error.message = messages.join('\n');
      }
      // Handle string detail
      else if (typeof data.detail === 'string') {
        error.message = data.detail;
      }
      // Handle object detail
      else if (data.detail) {
        error.message = JSON.stringify(data.detail);
      }
    }
    
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) =>
    api.post('/api/auth/login', new URLSearchParams(data), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }),
  getCurrentUser: () => api.get('/api/auth/me'),
};

export const documentsAPI = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  ingestWebsite: (url) => api.post('/api/documents/ingest-website', { url }),
  list: () => api.get('/api/documents/'),
  delete: (id) => api.delete(`/api/documents/${id}`),
};

export const chatAPI = {
  query: (query) => api.post('/api/chat/query', { query }),
  getHistory: () => api.get('/api/chat/history'),
  clearHistory: () => api.delete('/api/chat/history'),
};

export default api;