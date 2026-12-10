// i18next for the UI: the user's choice (localStorage), else the browser language, else English.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LANGUAGE, LANGUAGES, i18nResources, supportedLanguage } from '#shared/i18n/index.ts';

const STORAGE_KEY = 'doku-language';

function storedLanguage() {
  try {
    return supportedLanguage(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null; // e.g. private mode with blocked storage
  }
}

function startLanguage() {
  if (storedLanguage()) return storedLanguage();
  for (const code of navigator.languages ?? [navigator.language]) {
    if (supportedLanguage(code)) return supportedLanguage(code);
  }
  return DEFAULT_LANGUAGE;
}

i18n.use(initReactI18next).init({
  resources: i18nResources(),
  lng: startLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  initAsync: false,
  interpolation: { escapeValue: false }, // React escapes already
});

const applyLanguage = (code) => {
  document.documentElement.lang = code;
};
applyLanguage(i18n.language);
i18n.on('languageChanged', applyLanguage);

export function setLanguage(code) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // the choice then only lasts until reload
  }
  i18n.changeLanguage(code);
}

/** BCP 47 tag of the current language, for Intl and toLocaleString. */
export const currentLocale = () => LANGUAGES[i18n.resolvedLanguage]?.locale ?? LANGUAGES[DEFAULT_LANGUAGE].locale;

export default i18n;
