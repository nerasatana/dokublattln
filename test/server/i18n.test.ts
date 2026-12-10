// Message files: every key the code uses exists in English, all languages have the same keys and
// placeholders, and the PDF export follows the chosen language.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '#shared/i18n/index.ts';
import { CATEGORY_ICONS, CATEGORY_TONES } from '#shared/categories.ts';
import { TAG_GROUP_ICONS } from '#shared/tagGroups.ts';
import { projectRoot } from '../../server/config.ts';
import { pdfTexts } from '../../server/exportPdf.ts';

type Messages = { [key: string]: string | Messages };

const flatten = (messages: Messages, prefix = ''): [string, string][] =>
  Object.entries(messages).flatMap(([key, value]): [string, string][] =>
    typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]],
  );

const english = new Map(flatten(LANGUAGES.en.messages));
const namespaces = new Set(Object.keys(LANGUAGES.en.messages));
// A key used with { count } is stored as key_one / key_other
const exists = (key: string) => english.has(key) || english.has(`${key}_other`);

const sourceFiles = (dir: string) =>
  fs
    .readdirSync(path.join(projectRoot, dir), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => path.join(projectRoot, dir, file));

const sources = [...sourceFiles('client/src'), ...sourceFiles('server')].map((file) => ({
  file: path.relative(projectRoot, file),
  text: fs.readFileSync(file, 'utf8'),
}));

const literals = (text: string) => [...text.matchAll(/['"]([a-zA-Z]+(?:\.[a-zA-Z0-9-]+)+)['"]/g)].map((m) => m[1]);

// Error codes of the server are the keys under "serverErrors", e.g. 'entry.notFound'
const errorGroups = new Set(Object.keys(LANGUAGES.en.messages.serverErrors));
const isErrorCode = (key: string) => english.has(`serverErrors.${key}`);
const errorCodes = sources
  .filter(({ file }) => file.startsWith('server'))
  .flatMap(({ file, text }) =>
    literals(text)
      .filter((key) => errorGroups.has(key.split('.')[0]))
      .map((code) => ({ file, code })),
  );

// Every string literal shaped like "namespace.key" whose namespace exists in en.json (file names aside)
const usedKeys = sources.flatMap(({ file, text }) =>
  literals(text)
    .filter((key) => namespaces.has(key.split('.')[0]) && !/\.(json|png|jpe?g|webp|pdf|tsx?)$/.test(key))
    .filter((key) => !(file.startsWith('server') && isErrorCode(key)))
    .map((key) => ({ file, key })),
);

// Keys built at runtime, e.g. `view.${value}`: the part before ${ must be a group of keys
const keyPrefixes = sources.flatMap(({ file, text }) =>
  [...text.matchAll(/`([a-zA-Z]+(?:\.[a-zA-Z]+)*)\.\$\{/g)]
    .map((m) => m[1])
    .filter((prefix) => namespaces.has(prefix.split('.')[0]))
    .map((prefix) => ({ file, prefix })),
);

const placeholders = (text: string) => [...text.matchAll(/\{\{\s*(\w+)/g)].map((m) => m[1]).sort();

describe('message keys', () => {
  it('finds the keys used in the code', () => {
    expect(usedKeys.length).toBeGreaterThan(300);
    expect(keyPrefixes.length).toBeGreaterThan(5);
  });

  it('has every key used in the code in en.json', () => {
    const missing = usedKeys.filter(({ key }) => !exists(key)).map(({ file, key }) => `${file}: ${key}`);
    expect(missing).toEqual([]);
  });

  it('has a text for every error code the server sends', () => {
    expect(errorCodes.length).toBeGreaterThan(80);
    const missing = errorCodes.filter(({ code }) => !isErrorCode(code)).map(({ file, code }) => `${file}: ${code}`);
    expect(missing).toEqual([]);
  });

  it('has a group of keys for every key built at runtime', () => {
    const missing = keyPrefixes
      .filter(({ prefix }) => ![...english.keys()].some((key) => key.startsWith(`${prefix}.`)))
      .map(({ file, prefix }) => `${file}: ${prefix}.*`);
    expect(missing).toEqual([]);
  });

  it('names every category icon, tag group icon and colour', () => {
    const keys = [
      ...[...CATEGORY_ICONS, ...TAG_GROUP_ICONS].map((icon) => `icons.${icon}`),
      ...CATEGORY_TONES.map((tone) => `tones.${tone}`),
    ];
    expect(keys.filter((key) => !exists(key))).toEqual([]);
  });

  it.each(Object.keys(LANGUAGES).filter((code) => code !== 'en'))(
    '%s has the same keys and placeholders as English',
    (code) => {
      const other = new Map(flatten(LANGUAGES[code]!.messages));
      expect([...other.keys()].sort()).toEqual([...english.keys()].sort());
      const different = [...english].filter(
        ([key, text]) => placeholders(text).join() !== placeholders(other.get(key) ?? '').join(),
      );
      expect(different.map(([key]) => key)).toEqual([]);
    },
  );

  it('has no empty texts', () => {
    for (const { messages } of Object.values(LANGUAGES)) {
      expect(flatten(messages).filter(([, text]) => !String(text).trim())).toEqual([]);
    }
  });
});

describe('PDF texts', () => {
  it('uses the chosen language for labels and dates', () => {
    const de = pdfTexts('de');
    expect(de.t('pdf.pageOf', { n: 2, count: 5 })).toBe('Seite 2 von 5');
    expect(de.date('2026-11-21T10:05:00')).toBe('21.11.2026');

    const en = pdfTexts('en');
    expect(en.t('pdf.pageOf', { n: 2, count: 5 })).toBe('Page 2 of 5');
    expect(en.date('2026-11-21T10:05:00')).toBe('21/11/2026');
  });

  it('accepts regional codes and falls back to English for unknown ones', () => {
    expect(pdfTexts('de-AT').t('pdf.contents')).toBe('Inhalt');
    expect(pdfTexts('xx').t('pdf.contents')).toBe('Contents');
    expect(pdfTexts(undefined).t('pdf.contents')).toBe('Contents');
  });
});
