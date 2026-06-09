import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';
import { auth } from '../api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  permissions: string[];
  isAuthenticated: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (menuKey: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      permissions: [],
      isAuthenticated: false,

      login: async (phone, password) => {
        const response = await auth.login(phone, password);
        localStorage.setItem('accessToken',  response.accessToken);
        localStorage.setItem('refreshToken', response.refreshToken);
        set({
          user: response.user,
          accessToken: response.accessToken,
          refreshToken: response.refreshToken,
          permissions: response.permissions ?? [],
          isAuthenticated: true,
        });
      },

      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, accessToken: null, refreshToken: null, permissions: [], isAuthenticated: false });
      },

      hasPermission: (menuKey: string) => {
        const { permissions, user } = get();
        if (user?.roleName === 'SuperAdmin') return true;
        return permissions.includes(menuKey);
      },
    }),
    { name: 'society-auth' }
  )
);
