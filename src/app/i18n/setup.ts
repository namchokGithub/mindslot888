import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { th } from './th';
import { en } from './en';

export type AppLanguage = 'th' | 'en';

export function initI18n(initialLanguage: AppLanguage = 'th') {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources: {
        th,
        en,
      },
      lng: initialLanguage,
      fallbackLng: 'th',
      defaultNS: 'common',
      ns: Object.keys(th),
      initAsync: false,
      interpolation: {
        escapeValue: false,
      },
    });
  } else if (i18n.language !== initialLanguage) {
    void i18n.changeLanguage(initialLanguage);
  }

  if (typeof document !== 'undefined') {
    document.documentElement.lang = initialLanguage;
  }

  return i18n;
}

export { i18n };
