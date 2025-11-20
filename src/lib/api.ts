import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      if (token) {
        // Set Authorization header
        config.headers.set('Authorization', `Bearer ${token}`);
        // Debug: Log token (first 20 chars only for security)
        console.log('[API] Adding token to request:', {
          url: config.url,
          method: config.method,
          tokenPreview: token.substring(0, 20) + '...',
          hasAuthHeader: config.headers.has('Authorization'),
        });
      } else {
        // Remove Authorization header if no token
        config.headers.delete('Authorization');
        console.warn('[API] No token found in localStorage for request:', config.url);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle network errors
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.error('[API] Network error: Backend server is not running or not accessible');
      return Promise.reject(new Error('Cannot connect to server. Please make sure the backend is running.'));
    }

    if (error.response?.status === 401) {
      console.error('[API] 401 Unauthorized:', {
        url: error.config?.url,
        method: error.config?.method,
        hasAuthHeader: error.config?.headers?.has('Authorization'),
        authHeaderPreview: error.config?.headers?.get('Authorization')?.substring(0, 30) + '...',
      });
      // Unauthorized - clear token and redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        // Don't redirect automatically, let the component handle it
      }
    }
    return Promise.reject(error);
  }
);

export default api;

