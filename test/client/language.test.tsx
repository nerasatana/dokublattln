// Language: English by default, switchable in the header, remembered across reloads.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useTranslation } from 'react-i18next';
import i18n from '../../client/src/i18n.ts';
import LanguageMenu from '../../client/src/components/LanguageMenu.tsx';
import { muiTexts } from '../../client/src/muiTheme.ts';
import type { TFunction } from 'i18next';

const Page = () => {
  const { t } = useTranslation();
  return (
    <>
      <LanguageMenu />
      <h1>{t('nav.newEntry')}</h1>
    </>
  );
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.resetModules();
});

// A fresh copy of the module, as after a reload
const reloadI18n = async () => (await import('../../client/src/i18n.ts')).default;

describe('language', () => {
  it('starts in English', () => {
    render(<Page />);
    expect(screen.getByRole('heading').textContent).toBe('New entry');
    expect(document.documentElement.lang).toBe('en');
  });

  it('switches the texts and <html lang> and remembers the choice', () => {
    render(<Page />);
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Deutsch' }));

    expect(screen.getByRole('heading').textContent).toBe('Neuer Eintrag');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem('doku-language')).toBe('de');
    expect(screen.getByRole('button', { name: 'Sprache' })).toBeTruthy();
  });

  it('starts with the remembered language after a reload', async () => {
    localStorage.setItem('doku-language', 'de');
    expect((await reloadI18n()).language).toBe('de');
  });

  it('otherwise follows the browser language', async () => {
    vi.stubGlobal('navigator', { languages: ['fr-FR', 'de-AT'] });
    expect((await reloadI18n()).language).toBe('de');
  });

  it('uses English for unsupported browser languages', async () => {
    vi.stubGlobal('navigator', { languages: ['fr-FR'] });
    expect((await reloadI18n()).language).toBe('en');
  });

  it('passes the texts of MUI components in the language', () => {
    const props = (t: TFunction) => muiTexts(t).components?.MuiAutocomplete?.defaultProps;
    expect(props(i18n.getFixedT('en'))?.noOptionsText).toBe('No options');
    expect(props(i18n.getFixedT('de'))?.noOptionsText).toBe('Keine Optionen');
  });

  it('falls back to English for texts missing in a language', () => {
    i18n.addResource('en', 'translation', 'onlyEnglish.text', 'Only in English');
    i18n.changeLanguage('de');
    // A key that is not in the typed messages
    expect((i18n.t as (key: string) => string)('onlyEnglish.text')).toBe('Only in English');
  });
});
