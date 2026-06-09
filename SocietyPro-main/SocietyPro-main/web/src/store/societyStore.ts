import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SocietySettings } from '../types';
import { settings as settingsApi } from '../api';

interface SocietyState {
  settings: SocietySettings | null;
  loading: boolean;
  fetch: () => Promise<void>;
  update: (data: Partial<SocietySettings>) => Promise<void>;
}

const DEFAULT_SETTINGS: SocietySettings = {
  societyName: 'My Society',
  tagline: 'Smart Management',
  updatedAt: new Date().toISOString(),
};

export const useSocietyStore = create<SocietyState>()(
  persist(
    (set) => ({
      settings: null,
      loading: false,

      fetch: async () => {
        set({ loading: true });
        try {
          const data = await settingsApi.get();
          set({ settings: data });
        } catch {
          set({ settings: DEFAULT_SETTINGS });
        } finally {
          set({ loading: false });
        }
      },

      update: async (data) => {
        const updated = await settingsApi.update(data);
        set({ settings: updated });
      },
    }),
    {
      name: 'society-settings',
      // Only persist the settings object, not loading state
      partialize: (state) => ({ settings: state.settings }),
    }
  )
);
