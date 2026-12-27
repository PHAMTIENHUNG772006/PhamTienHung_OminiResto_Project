import { create } from 'zustand';
import { User } from '../types/api.types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string, refreshToken?: string) => void;
  updateTokens: (token: string, refreshToken?: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Clean up legacy tokens from localStorage to enforce pure HttpOnly cookie security
  try {
    localStorage.removeItem('rest_token');
    localStorage.removeItem('rest_refresh_token');
  } catch (e) {
    // Ignore in SSR/restricted environments
  }

  const storedUser = localStorage.getItem('rest_user');

  return {
    user: storedUser ? JSON.parse(storedUser) : null,
    token: null,
    refreshToken: null,
    isAuthenticated: !!storedUser,
    login: (user, token, refreshToken) => {
      localStorage.setItem('rest_user', JSON.stringify(user));
      // In HttpOnly cookie architecture, token is saved exclusively in the browser's HttpOnly cookie.
      // Token is kept only in memory if needed for non-cookie transports.
      set({ user, token: token || null, refreshToken: refreshToken || null, isAuthenticated: true });
    },
    updateTokens: (token, refreshToken) => {
      set((state) => ({ ...state, token: token || state.token, refreshToken: refreshToken || state.refreshToken }));
    },
    logout: () => {
      localStorage.removeItem('rest_user');
      localStorage.removeItem('rest_token');
      localStorage.removeItem('rest_refresh_token');
      set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
    }
  };
});

