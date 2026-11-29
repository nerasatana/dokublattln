// Checking form data before anything is written. Every rule: one row in a table.

import { describe, expect, it } from 'vitest';
import { validateInput, validateLinks } from '../../server/entries.js';
import { normalizeUrl } from '../../shared/links.js';
import { entryInput } from '../helpers/factories.js';

describe('validateInput', () => {
  it('accepts valid data and tidies it up', () => {
    const result = validateInput(
      entryInput({ title: '  Zwei   Leerzeichen ', tags: 'a, b, A', description: ' Text\r\nZeile 2 ' }),
    );
    expect(result).toMatchObject({
      title: 'Zwei Leerzeichen',
      tags: ['a', 'b'],
      description: 'Text\nZeile 2',
      attachments: [],
      photos: [],
    });
  });

  it('keeps the existing links when the form sends none', () => {
    expect(validateInput(entryInput())).not.toHaveProperty('links');
    expect(validateInput(entryInput({ links: [] }))).toHaveProperty('links', []);
  });

  // [what is wrong, override, expected message]
  it.each([
    ['missing title', { title: '' }, /Titel eingeben/],
    ['title only spaces', { title: '   ' }, /Titel eingeben/],
    ['title too long', { title: 'x'.repeat(201) }, /Titel.*zu lang/],
    ['title not text', { title: 42 }, /ungültiges Format/],
    ['missing category', { category: '' }, /Kategorie wählen/],
    ['unknown category', { category: 'Erfunden' }, /gültige Kategorie/],
    ['no tags', { tags: [] }, /mindestens einen Tag/],
    ['too many tags', { tags: Array.from({ length: 31 }, (_, i) => `t${i}`) }, /höchstens 30 Tags/],
    ['tag too long', { tags: ['x'.repeat(51)] }, /Tag .* zu lang/],
    ['tags in a wrong format', { tags: { a: 1 } }, /Tags haben ein ungültiges Format/],
    ['missing description', { description: '' }, /Beschreibung eingeben/],
    ['description too long', { description: 'x'.repeat(20_001) }, /Beschreibung.*zu lang/],
    ['text too long', { ocrText: 'x'.repeat(100_001) }, /Text.*zu lang/],
    ['photos not a list', { photos: 'a.jpg' }, /Fotos haben ein ungültiges Format/],
    ['a photo with a forged file name', { photos: [{ file: '../../etc/passwd' }] }, /Ungültiges Foto/],
    ['too many photos', { photos: Array.from({ length: 21 }, () => ({ file: 'x.jpg' })) }, /Höchstens 20 Fotos/],
    ['an attachment with a forged file name', { attachments: [{ file: 'x.pdf', name: 'x' }] }, /Ungültiger Anhang/],
    ['too many attachments', { attachments: Array.from({ length: 11 }, () => ({})) }, /Höchstens 10 PDF/],
  ])('rejects %s', (_, override, message) => {
    expect(() => validateInput(entryInput(override))).toThrow(message);
  });
});

describe('validateLinks', () => {
  it('adds https:// and tidies the label', () => {
    expect(validateLinks([{ url: ' www.beispiel.at ', label: ' Mein   Link ' }])).toEqual([
      { url: 'https://www.beispiel.at/', label: 'Mein Link' },
    ]);
  });

  it.each([
    ['not a list', 'https://a.at', /ungültiges Format/],
    ['an empty address', [{ url: '' }], /Adresse \(URL\) eingeben/],
    ['javascript:', [{ url: 'javascript:alert(1)' }], /keine gültige Webadresse/],
    ['too many links', Array.from({ length: 21 }, () => ({ url: 'a.at' })), /Höchstens 20 Links/],
  ])('rejects %s', (_, links, message) => {
    expect(() => validateLinks(links)).toThrow(message);
  });
});

describe('normalizeUrl (shared by server and browser)', () => {
  it.each([
    ['www.beispiel.at', 'https://www.beispiel.at/'],
    ['http://beispiel.at/pfad?x=1', 'http://beispiel.at/pfad?x=1'],
    ['beispiel.at:8080', 'https://beispiel.at:8080/'],
    ['http://localhost:3000', 'http://localhost:3000/'],
    ['  https://a.at  ', 'https://a.at/'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected);
  });

  it.each([
    ['javascript:alert(1)'],
    ['mailto:a@b.at'],
    ['file:///C:/geheim.txt'],
    ['ftp://a.at'],
    ['hallo'],
    ['https://user:passwort@a.at'],
    [''],
    [`https://a.at/${'x'.repeat(2000)}`],
  ])('rejects %s', (input) => {
    expect(normalizeUrl(input)).toBeNull();
  });
});
