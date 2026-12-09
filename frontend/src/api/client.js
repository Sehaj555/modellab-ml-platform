import axios from 'axios';

// In production, set VITE_API_URL to your deployed FastAPI backend URL (ending in /api/v1).
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000,
});

// Request interceptor: automatically attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    const isAuthEndpoint =
      config.url?.includes('/auth/login') || config.url?.includes('/auth/register');
    if (isAuthEndpoint) {
      delete config.headers.Authorization;
      return config;
    }

    const token = localStorage.getItem('modellab_token');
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
      const isTimeout = error.code === 'ECONNABORTED';
      const netError = new Error(
        isTimeout
          ? `Request timed out waiting for ModelLab API (${API_BASE_URL}). If the backend was asleep on Render Free Tier, please retry in a few seconds.`
          : `Unable to connect to ModelLab API (${API_BASE_URL}). Please verify the backend server is reachable.`
      );
      netError.status = 0;
      return Promise.reject(netError);
    } else {
      return Promise.reject(error);
    }
  }
);

export default apiClient;
