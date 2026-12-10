// All languages of the UI and the PDF export. To add one: a message file next to this one plus one line
// below (locale: BCP 47 tag for dates and numbers). Missing texts fall back to English.
import de from './de.json' with { type: 'json' };
import en from './en.json' with { type: 'json' };

export const LANGUAGES: Record<string, { name: string; locale: string; messages: typeof en }> = {
  en: { name: 'English', locale: 'en-GB', messages: en },
  de: { name: 'Deutsch', locale: 'de-DE', messages: de },
};

export const DEFAULT_LANGUAGE = 'en';

/** The supported language for a code like "de-AT", or the default. */
export const supportedLanguage = (code: unknown): string | null => {
  const base = String(code ?? '')
    .toLowerCase()
    .split('-')[0];
  return Object.hasOwn(LANGUAGES, base) ? base : null;
};

export const i18nResources = () =>
  Object.fromEntries(Object.entries(LANGUAGES).map(([code, { messages }]) => [code, { translation: messages }]));
