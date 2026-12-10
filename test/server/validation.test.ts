import { describe, expect, it } from 'vitest';
import { validateInput, validateLinks } from '../../server/entries.ts';
import { normalizeUrl } from '#shared/links.ts';
import { entryInput } from '../helpers/factories.ts';
import { errorOf } from '../helpers/errors.ts';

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

  it.each([
    ['missing title', { title: '' }, { code: 'entry.titleMissing' }],
    ['title only spaces', { title: '   ' }, { code: 'entry.titleMissing' }],
    ['title too long', { title: 'x'.repeat(201) }, { code: 'field.tooLong', params: { field: 'title', max: 200 } }],
    ['title not text', { title: 42 }, { code: 'field.invalidFormat', params: { field: 'title' } }],
    ['missing category', { category: '' }, { code: 'entry.categoryMissing' }],
    ['unknown category', { category: 'Erfunden' }, { code: 'entry.categoryInvalid' }],
    ['no tags', { tags: [] }, { code: 'entry.tagsMissing' }],
    [
      'too many tags',
      { tags: Array.from({ length: 31 }, (_, i) => `t${i}`) },
      { code: 'entry.tooManyTags', params: { max: 30 } },
    ],
    ['tag too long', { tags: ['x'.repeat(51)] }, { code: 'entry.tagTooLong', params: { max: 50 } }],
    ['tags in a wrong format', { tags: { a: 1 } }, { code: 'entry.tagsInvalidFormat' }],
    ['missing description', { description: '' }, { code: 'entry.descriptionMissing' }],
    [
      'description too long',
      { description: 'x'.repeat(20_001) },
      { code: 'field.tooLong', params: { field: 'description' } },
    ],
    ['text too long', { ocrText: 'x'.repeat(100_001) }, { code: 'field.tooLong', params: { field: 'ocrText' } }],
    ['photos not a list', { photos: 'a.jpg' }, { code: 'photo.invalidFormat' }],
    ['a photo with a forged file name', { photos: [{ file: '../../etc/passwd' }] }, { code: 'photo.invalid' }],
    [
      'too many photos',
      { photos: Array.from({ length: 21 }, () => ({ file: 'x.jpg' })) },
      { code: 'photo.tooMany', params: { max: 20 } },
    ],
    [
      'an attachment with a forged file name',
      { attachments: [{ file: 'x.pdf', name: 'x' }] },
      { code: 'attachment.invalid' },
    ],
    [
      'too many attachments',
      { attachments: Array.from({ length: 11 }, () => ({})) },
      { code: 'attachment.tooMany', params: { max: 10 } },
    ],
  ])('rejects %s', (_, override, expected) => {
    expect(errorOf(() => validateInput(entryInput(override)))).toMatchObject(expected);
  });
});

describe('validateLinks', () => {
  it('adds https:// and tidies the label', () => {
    expect(validateLinks([{ url: ' www.beispiel.at ', label: ' Mein   Link ' }])).toEqual([
      { url: 'https://www.beispiel.at/', label: 'Mein Link' },
    ]);
  });

  it.each([
    ['not a list', 'https://a.at', { code: 'link.invalidFormat' }],
    ['an empty address', [{ url: '' }], { code: 'link.urlMissing' }],
    [
      'javascript:',
      [{ url: 'javascript:alert(1)' }],
      { code: 'link.urlInvalid', params: { url: 'javascript:alert(1)' } },
    ],
    [
      'too many links',
      Array.from({ length: 21 }, () => ({ url: 'a.at' })),
      { code: 'link.tooMany', params: { max: 20 } },
    ],
  ])('rejects %s', (_, links, expected) => {
    expect(errorOf(() => validateLinks(links))).toMatchObject(expected);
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
