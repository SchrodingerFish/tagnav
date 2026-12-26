import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import zh from '../locales/zh.json';
import en from '../locales/en.json';
import ja from '../locales/ja.json';
import ko from '../locales/ko.json';

const detector = new LanguageDetector();

i18n
  .use(detector)
  .use(initReactI18next)
  .init({
    resources: {
      zh: { translation: zh },
      en: { translation: en },
      ja: { translation: ja },
      ko: { translation: ko },
    },
    // Match the server on the first render without overwriting a saved preference.
    lng: 'zh',
    fallbackLng: 'zh',
    supportedLngs: ['zh', 'en', 'ja', 'ko'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: [],
    },
  });

export function restoreLanguage() {
  const remember = (language: string) => detector.cacheUserLanguage(language, ['localStorage']);
  i18n.on('languageChanged', remember);
  void i18n.changeLanguage();
  return () => { i18n.off('languageChanged', remember); };
}

export default i18n;
