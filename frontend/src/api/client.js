import axios from 'axios';

// In development, set VITE_API_URL to override the backend URL.
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor: automatically attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    // Auth endpoints (login and register) should always reach the real backend
    const isAuthEndpoint = config.url?.includes('/auth/login') || config.url?.includes('/auth/register');
    if (isAuthEndpoint) {
      delete config.headers.Authorization;
      return config;
    }

    const token = localStorage.getItem('modellab_token');
    if (token === 'demo-preview-jwt-token') {
      const demoErr = new Error('Demo mode: no network request made');
      demoErr.status = 0;
      return Promise.reject(demoErr);
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401s and standardize error messages
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        localStorage.removeItem('modellab_token');
        localStorage.removeItem('modellab_user');
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }

      let message = 'An unexpected error occurred.';
      const data = error.response.data;

      if (typeof data === 'string') {
        message = data;
      } else if (data?.detail) {
        if (typeof data.detail === 'string') {
          message = data.detail;
        } else if (Array.isArray(data.detail)) {
          message = data.detail.map((d) => d.msg || JSON.stringify(d)).join(', ');
        }
      } else if (data?.message) {
        message = data.message;
      }

      const formattedError = new Error(message);
      formattedError.status = error.response.status;
      formattedError.original = error;
      return Promise.reject(formattedError);
    } else if (error.request) {
      const netError = new Error('Unable to connect to ModelLab API. Please verify the backend is running at http://127.0.0.1:8000');
      netError.status = 0;
      return Promise.reject(netError);
    } else {
      return Promise.reject(error);
    }
  }
);

export default apiClient;
