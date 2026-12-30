import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppLanguage } from '@/app/i18n/setup';

export type AppTheme = 'dark' | 'light';
export type MotionPreference = 'system' | 'reduced' | 'full';

export interface SettingsState {
  theme: AppTheme;
  language: AppLanguage;
  motion: MotionPreference;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  setLanguage: (language: AppLanguage) => void;
  toggleLanguage: () => void;
  setMotion: (motion: MotionPreference) => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS = {
  theme: 'dark' as AppTheme,
  language: 'th' as AppLanguage,
  motion: 'system' as MotionPreference,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      setLanguage: (language) => set({ language }),
      toggleLanguage: () =>
        set((state) => ({ language: state.language === 'th' ? 'en' : 'th' })),
      setMotion: (motion) => set({ motion }),
      resetSettings: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'mindslot888-settings',
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        motion: state.motion,
      }),
    },
  ),
);
