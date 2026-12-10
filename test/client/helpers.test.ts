import { describe, expect, it } from 'vitest';
import { formatDate, formatSize, imageFileError, pdfFileName } from '../../client/src/helpers.ts';
import { isNotFoundError } from '../../client/src/api.ts';
import i18n from '../../client/src/i18n.ts';

describe('pdfFileName', () => {
  const date = new Date(2026, 10, 21); // 21 Nov 2026

  it.each([
    ['a typical title', 'Kühlschrank – Größe prüfen!', '20261121_kuehlschrank_groesse_pruefen'],
    ['every umlaut and ß', 'Äpfel Öl Übung Maß', '20261121_aepfel_oel_uebung_mass'],
    ['accents', 'Café Crème', '20261121_cafe_creme'],
    ['only special characters', '!!!', '20261121'],
    ['no title', undefined, '20261121'],
    ['a very long title (max. 80 characters, no trailing _)', `${'a'.repeat(79)} b`, `20261121_${'a'.repeat(79)}`],
  ])('%s', (_, title, expected) => {
    expect(pdfFileName(title, date)).toBe(expected);
  });
});

describe('formatSize', () => {
  it.each([
    [undefined, ''],
    [100, '1 KB'],
    [2048, '2 KB'],
    [1.5 * 1024 * 1024, '1.5 MB'],
  ])('%s bytes → "%s"', (bytes, expected) => {
    expect(formatSize(bytes)).toBe(expected);
  });

  it('uses the decimal comma in German', () => {
    i18n.changeLanguage('de');
    expect(formatSize(1.5 * 1024 * 1024)).toBe('1,5 MB');
  });
});

describe('formatDate', () => {
  it('shows a dash for an invalid date', () => {
    expect(formatDate('kein Datum')).toBe('–');
  });

  it('follows the language', () => {
    expect(formatDate('2026-11-21T10:05:00')).toMatch(/21 Nov 2026/);
    i18n.changeLanguage('de');
    expect(formatDate('2026-11-21T10:05:00')).toMatch(/21\.11\.2026/);
  });
});

describe('imageFileError', () => {
  it.each([
    ['a JPG', { type: 'image/jpeg', size: 1000 }, ''],
    ['a PDF', { type: 'application/pdf', size: 1000 }, 'Not an image in JPG, PNG or WebP format.'],
    ['a huge image', { type: 'image/png', size: 16 * 1024 * 1024 }, 'Too large (at most 15 MB).'],
  ])('%s', (_, file, expected) => {
    expect(imageFileError(file as File)).toBe(expected);
  });
});

describe('isNotFoundError (→ 404 page)', () => {
  it.each([
    [404, true],
    [400, true],
    [500, false],
    [undefined, false],
  ])('status %s → %s', (status, expected) => {
    expect(isNotFoundError(Object.assign(new Error('x'), { status }))).toBe(expected);
  });
});
