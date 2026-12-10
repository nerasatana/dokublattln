// Message keys are checked at compile time against en.json: t('typo.key') is a type error.
import 'i18next';
import type en from './en.json' with { type: 'json' };

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof en };
  }
}
