import api from './api';
import { useAuthStore } from './auth-store';

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

export const authService = {
  login: async (credentials: LoginDto): Promise<AuthResponse> => {
    const response = await api.post<{ data: AuthResponse }>('/auth/login', credentials);
    // Backend TransformInterceptor wraps response in { data: ... }
    const authData = response.data.data || response.data;
    console.log('[Auth] Login response:', {
      rawResponse: response.data,
      authData,
      hasToken: !!authData.access_token,
      tokenPreview: authData.access_token?.substring(0, 20) + '...',
      user: authData.user,
    });
    const { setAuth } = useAuthStore.getState();
    setAuth(authData.user, authData.access_token);
    // Verify token was saved
    const savedToken = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    console.log('[Auth] Token saved to localStorage:', !!savedToken, savedToken?.substring(0, 20) + '...');
    return authData;
  },

  logout: () => {
    const { clearAuth } = useAuthStore.getState();
    clearAuth();
  },

  getProfile: async () => {
    // Check token before making request
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) {
      throw new Error('No token found');
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[Auth] Getting profile, token exists:', !!token);
    }
    
    try {
      const response = await api.get<{ data: unknown }>('/auth/me');
      // Backend TransformInterceptor wraps response in { data: ... }
      return response.data.data || response.data;
    } catch (error) {
      // Re-throw error but don't log it here (api interceptor handles it)
      throw error;
    }
  },
};

