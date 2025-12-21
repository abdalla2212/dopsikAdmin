'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/lib/auth-store';
import { authService } from '@/lib/auth';
import { Sidebar } from '@/components/sidebar';
import DialogProvider from '@/components/DialogProvider';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, user, clearAuth, isInitialized, initialize } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    // Initialize auth state from localStorage
    if (!isInitialized) {
      initialize();
    }
  }, [isInitialized, initialize]);

  useEffect(() => {
    const checkAuth = async () => {
      // Wait for initialization
      if (!isInitialized) {
        return;
      }

      setIsChecking(true);

      // Check for token in localStorage first
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const userStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null;

      // If no token, redirect to login
      if (!token) {
        router.push('/login');
        setIsChecking(false);
        return;
      }

      // If token exists but store is not authenticated, try to restore from localStorage
      if (!isAuthenticated && token && userStr) {
        try {
          const user = JSON.parse(userStr);
          const { setAuth } = useAuthStore.getState();
          setAuth(user, token);
        } catch {
          // Invalid stored data, clear it
          clearAuth();
          router.push('/login');
          setIsChecking(false);
          return;
        }
      }

      // Verify token is still valid with API
      try {
        await authService.getProfile();
        setConnectionError(false);
        setIsChecking(false);
      } catch (error) {
        // If it's a network error, don't clear auth immediately
        // Just show error and let user retry
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (errorMessage.includes('Cannot connect to server')) {
          if (process.env.NODE_ENV === 'development') {
            console.warn('Backend server is not running');
          }
          setConnectionError(true);
          setIsChecking(false);
          // Don't redirect, show error message instead
          return;
        }
        // For 401 errors, token is invalid - clear auth and redirect silently
        if (error && typeof error === 'object' && 'response' in error) {
          const axiosError = error as { response?: { status?: number } };
          if (axiosError.response?.status === 401) {
            // Token expired or invalid - expected behavior, handle silently
            clearAuth();
            router.push('/login');
            setIsChecking(false);
            return;
          }
        }
        // For other errors, also redirect to login
        clearAuth();
        router.push('/login');
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [isInitialized, isAuthenticated, router, clearAuth]);

  // Show loading state while checking
  if (!isInitialized || isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="mt-4 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className="lg:pl-64">
        <nav className="bg-white shadow-sm sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 justify-between items-center">
              <div className="flex items-center">
                <h1 className="text-xl font-semibold text-gray-900 hidden lg:block">Admin Dashboard</h1>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-700">{user?.name}</span>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {user?.role}
                </span>
                <button
                  onClick={() => {
                    authService.logout();
                    router.push('/login');
                  }}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </nav>
        {connectionError && (
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Cannot connect to backend server
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>Cannot connect to the backend API. Please check your internet connection and try again.</p>
                    <button
                      onClick={() => {
                        setConnectionError(false);
                        setIsChecking(true);
                        // Retry connection
                        const checkAuth = async () => {
                          try {
                            await authService.getProfile();
                            setConnectionError(false);
                            setIsChecking(false);
                          } catch {
                            setConnectionError(true);
                            setIsChecking(false);
                          }
                        };
                        checkAuth();
                      }}
                      className="mt-2 text-sm font-medium text-red-800 underline hover:text-red-900"
                    >
                      Retry connection
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#333',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            padding: '16px',
            fontSize: '14px',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <DialogProvider />
    </div>
  );
}

