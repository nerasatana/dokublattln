// i18next for the UI: the user's choice (localStorage), else the browser language, else English.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LANGUAGE, LANGUAGES, i18nResources, supportedLanguage } from '#shared/i18n/index.ts';

const STORAGE_KEY = 'doku-language';

const storedLanguage = (): string | null => {
  try {
    return supportedLanguage(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null; // e.g. private mode with blocked storage
  }
};

const startLanguage = (): string => {
  const stored = storedLanguage();
  if (stored) return stored;
  for (const code of navigator.languages ?? [navigator.language]) {
    const language = supportedLanguage(code);
    if (language) return language;
  }
  return DEFAULT_LANGUAGE;
};

void i18n.use(initReactI18next).init({
  resources: i18nResources(),
  lng: startLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  initAsync: false,
  interpolation: { escapeValue: false }, // React escapes already
});

const applyLanguage = (code: string) => {
  document.documentElement.lang = code;
};
applyLanguage(i18n.language);
i18n.on('languageChanged', applyLanguage);

export const setLanguage = (code: string) => {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // the choice then only lasts until reload
  }
  void i18n.changeLanguage(code);
};

/** BCP 47 tag of the current language, for Intl and toLocaleString. */
export const currentLocale = (): string =>
  LANGUAGES[i18n.resolvedLanguage ?? DEFAULT_LANGUAGE]?.locale ?? LANGUAGES[DEFAULT_LANGUAGE]?.locale ?? 'en-GB';

export default i18n;
