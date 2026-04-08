import { create } from 'zustand';
import { APIFETCH } from '../api/axios';

interface AuthUser {
  id: number;
  email: string;
  role: string;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isChecking: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isChecking: true,

  login: async (email, password) => {
    const res = await APIFETCH.post('/auth/login', { email, password });
    set({ user: res.data.user, isAuthenticated: true });
  },

  register: async (name, email, password) => {
    const res = await APIFETCH.post('/auth/register', { name, email, password });
    set({ user: res.data.user, isAuthenticated: true });
  },

  logout: async () => {
    await APIFETCH.post('/auth/logout');
    set({ user: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    set({ isChecking: true });
    try {
      const res = await APIFETCH.get('/auth/check-auth');
      set({ user: res.data.user, isAuthenticated: true, isChecking: false });
    } catch {
      set({ user: null, isAuthenticated: false, isChecking: false });
    }
  },
}));
