import { useEffect, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { i18n, initI18n } from '@/app/i18n/setup';
import { useSettingsStore } from '@/stores/settings';

initI18n(useSettingsStore.getState().language);

export function AppProviders({ children }: { children: ReactNode }) {
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const motion = useSettingsStore((s) => s.motion);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    initI18n(language);
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    if (motion === 'reduced') {
      root.dataset.motion = 'reduced';
      return;
    }
    if (motion === 'full') {
      root.dataset.motion = 'full';
      return;
    }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      root.dataset.motion = media.matches ? 'reduced' : 'full';
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [motion]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
