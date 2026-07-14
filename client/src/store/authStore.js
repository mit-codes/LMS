import { create } from 'zustand';
import api from '@/lib/api';

const useAuthStore = create((set, get) => ({
  user: (() => { try { return JSON.parse(sessionStorage.getItem('user')); } catch { return null; } })(),
  token: sessionStorage.getItem('token') || null,
  isLoading: false,
  error: null,

  isAuthenticated: () => !!get().token,
  isAdmin: () => get().user?.role === 'admin',
  isStudent: () => get().user?.role === 'student',

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', JSON.stringify(user));
      set({ user, token, isLoading: false, error: null });
      return { success: true, user };
    } catch (error) {
      set({ isLoading: false, error: error.message });
      return { success: false, message: error.message };
    }
  },

  logout: () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    set({ user: null, token: null, error: null });
  },

  fetchMe: async () => {
    try {
      const response = await api.get('/auth/me');
      const user = response.data;
      sessionStorage.setItem('user', JSON.stringify(user));
      set({ user });
      return user;
    } catch {
      get().logout();
      return null;
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    set({ isLoading: true, error: null });
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      set({ isLoading: false, error: error.message });
      return { success: false, message: error.message };
    }
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
