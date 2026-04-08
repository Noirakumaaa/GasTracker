import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '/api';

export const APIFETCH = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Need this for cookies (auth)
  headers: {
    'Content-Type': 'application/json',
  },
});

APIFETCH.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const isAuthRoute = window.location.pathname.startsWith('/login') ||
                          window.location.pathname.startsWith('/register');
      const isCheckAuth = error.config?.url?.includes('/auth/check-auth');
      if (!isAuthRoute && !isCheckAuth) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
