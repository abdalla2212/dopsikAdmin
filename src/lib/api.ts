import axios from 'axios';

// Remove trailing slash from API URL
const getApiUrl = () => {
  // Check if running locally (development mode)
  if (process.env.NODE_ENV === 'development') {
    // Use local API URL in development, fallback to env variable, then default localhost
    const localUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    const url = localUrl.endsWith('/') ? localUrl.slice(0, -1) : localUrl;
    return url;
  }
  
  // Production: use env variable or Vercel URL
  const url = process.env.NEXT_PUBLIC_API_URL || 'https://dopsik-backend-3teyt6993-safwats-projects-0c1093aa.vercel.app';
  return url.endsWith('/') ? url.slice(0, -1) : url;
};

const API_URL = getApiUrl();

// Log API URL for debugging (only in development)
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  console.log('[API] Using API URL:', API_URL);
}

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // withCredentials disabled for Vercel deployment - using JWT tokens instead
  // withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    // Remove Content-Type header for FormData - axios will set it automatically with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    // Only log requests in development and for non-upload endpoints (to reduce noise)
    const isUploadRequest = config.url?.includes('/upload/') || config.url?.includes('/blog/upload');
    if (process.env.NODE_ENV === 'development' && !isUploadRequest) {
      // Only log important requests, skip frequent ones like auth/me
      const shouldLog = !config.url?.includes('/auth/me');
      if (shouldLog) {
        console.log('[API] Making request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
        });
      }
    }

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      if (token) {
        // Set Authorization header
        config.headers.set('Authorization', `Bearer ${token}`);
        // Only log token addition in development for debugging auth issues
        if (process.env.NODE_ENV === 'development' && config.url?.includes('/auth/')) {
          console.log('[API] Adding token to request:', {
            url: config.url,
            tokenPreview: token.substring(0, 20) + '...',
          });
        }
      } else {
        // Remove Authorization header if no token
        config.headers.delete('Authorization');
        // Only warn if it's not an auth endpoint (auth endpoints don't need tokens)
        if (!config.url?.includes('/auth/login')) {
          console.warn('[API] No token found in localStorage for request:', config.url);
        }
      }
    }
    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Check if it's a network error (no response from server)
    const isNetworkError = 
      !error.response && (
        error.code === 'ERR_NETWORK' || 
        error.message === 'Network Error' ||
        error.message?.includes('Network Error') ||
        error.message?.includes('Failed to fetch') ||
        error.message?.includes('CORS') ||
        error.code === 'ECONNREFUSED' ||
        error.code === 'ETIMEDOUT'
      );

    if (isNetworkError) {
      const errorDetails = {
        code: error.code || 'UNKNOWN',
        message: error.message || 'Network error',
        baseURL: API_URL,
        url: error.config?.url || 'unknown',
        fullURL: error.config ? `${API_URL}${error.config.url}` : 'unknown',
        requestMethod: error.config?.method || 'unknown',
      };
      console.error('[API] Network error:', errorDetails);
      console.error('[API] Full error object:', error);
      return Promise.reject(new Error('Cannot connect to server. Please make sure the backend is running.'));
    }

    // Handle HTTP errors
    if (error.response?.status === 401) {
      // Check if this is a token validation request (expected 401)
      const isTokenValidation = error.config?.url === '/auth/me';
      
      if (!isTokenValidation) {
        // Only log unexpected 401 errors
        const headers = error.config?.headers;
        const authHeader = headers?.Authorization || headers?.authorization || 
                          (typeof headers?.get === 'function' ? headers.get('Authorization') : null) ||
                          (headers && 'Authorization' in headers ? headers['Authorization'] : null);
        const hasAuthHeader = !!authHeader;
        
        console.warn('[API] 401 Unauthorized:', {
          url: error.config?.url,
          method: error.config?.method,
          hasAuthHeader,
          authHeaderPreview: authHeader ? (typeof authHeader === 'string' ? authHeader.substring(0, 30) + '...' : 'present') : 'none',
          responseData: error.response?.data,
          errorMessage: error.response?.data?.message || error.response?.data?.error || 'Unauthorized',
        });
      } else {
        // Silent handling for expected token validation failures
        if (process.env.NODE_ENV === 'development') {
          console.log('[API] Token validation failed (expected):', {
            url: error.config?.url,
            message: 'Token expired or invalid',
          });
        }
      }
      
      // Unauthorized - clear token and redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        // Don't redirect automatically, let the component handle it
      }
    }

    // Log other errors for debugging
    if (error.response) {
      const errorData = error.response.data;
      console.error('[API] HTTP error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        url: error.config?.url,
        method: error.config?.method,
        data: errorData,
        message: errorData?.message || errorData?.error || error.message,
        validationErrors: errorData?.message?.constructor === Array ? errorData.message : undefined,
      });
    } else {
      console.error('[API] Error without response:', {
        message: error.message,
        code: error.code,
        config: error.config,
      });
    }

    return Promise.reject(error);
  }
);

export default api;

