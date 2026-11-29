// Entry ↔ Markdown file: the files are the source of truth, so nothing may get lost on the way.

import { describe, expect, it } from 'vitest';
import { entryToMarkdown, markdownToEntry, splitFrontMatter, tagsAsList } from '../../server/markdown.js';
import { storedEntry } from '../helpers/factories.js';

const roundTrip = (entry) => markdownToEntry(entryToMarkdown(entry));

describe('entry → Markdown → entry', () => {
  it.each([
    ['a plain entry', storedEntry()],
    ['photos', storedEntry({ photos: ['20261128-090000-test.jpg', '20261128-090000-test-abc123.png'] })],
    ['attachments', storedEntry({ attachments: [{ file: '20261128-090000-test-abc123.pdf', name: 'Anleitung.pdf' }] })],
    [
      'links with and without label',
      storedEntry({
        links: [
          { url: 'https://example.at/', label: 'Beispiel' },
          { url: 'https://a.at/', label: '' },
        ],
      }),
    ],
    [
      'a review flag with note',
      storedEntry({ review: { flaggedAt: '2026-11-28T10:00:00.000Z', note: 'Nummer prüfen' } }),
    ],
    ['the last review date', storedEntry({ lastReviewed: '2026-11-20T10:00:00.000Z' })],
    ['special characters', storedEntry({ title: 'Kühlschrank: "Temp" – 4 °C # #', tags: ['a: b', '[x]'] })],
    [
      'Markdown with ## headings in the text',
      storedEntry({ ocrText: '## Erster Tag\n\n- Punkt\n\n## Zweiter Tag\n\nText' }),
    ],
    ['multi-line description', storedEntry({ description: 'Zeile 1\n\nZeile 2' })],
  ])('keeps %s', (_, entry) => {
    expect(roundTrip(entry)).toEqual(entry);
  });

  it('writes the tags on one line', () => {
    expect(entryToMarkdown(storedEntry({ tags: ['Küche', 'Wartung'] }))).toContain('tags: [ Küche, Wartung ]');
  });
});

describe('reading files written by hand or by older versions', () => {
  const file = (frontMatter, body = '') => `---\n${frontMatter}\n---\n${body}`;

  it('ignores a byte order mark and Windows line ends', () => {
    const content = '﻿---\r\nid: x\r\ntitle: Titel\r\n---\r\n## Description\r\n\r\nText\r\n';
    expect(markdownToEntry(content)).toMatchObject({ id: 'x', title: 'Titel', description: 'Text' });
  });

  it('throws without front matter', () => {
    expect(() => splitFrontMatter('nur Text')).toThrow(/front matter/);
  });

  it('takes everything as description when the section headings are missing', () => {
    expect(markdownToEntry(file('title: T', 'Einfach Text\n\nmit Absatz'))).toMatchObject({
      description: 'Einfach Text\n\nmit Absatz',
      ocrText: '',
    });
  });

  it('accepts tags as comma-separated text', () => {
    expect(markdownToEntry(file('tags: Küche, Wartung')).tags).toEqual(['Küche', 'Wartung']);
  });

  it('reads the single "photo" of older files', () => {
    expect(markdownToEntry(file('photo: alt.jpg')).photos).toEqual(['alt.jpg']);
  });

  it('accepts plain addresses as links and drops non-web ones', () => {
    const links = markdownToEntry(file('links:\n  - https://a.at\n  - javascript:alert(1)\n  - url: ftp://x.at')).links;
    expect(links).toEqual([{ url: 'https://a.at', label: '' }]);
  });

  it('counts "review: true" as flagged', () => {
    expect(markdownToEntry(file('review: true')).review).toEqual({ flaggedAt: '', note: '' });
  });

  it('fills in missing fields', () => {
    expect(markdownToEntry(file('id: x'))).toMatchObject({
      title: '',
      tags: [],
      photos: [],
      attachments: [],
      links: [],
      review: null,
      lastReviewed: null,
    });
  });
});

describe('tagsAsList', () => {
  it.each([
    ['a list', ['a', 'b'], ['a', 'b']],
    ['comma-separated text', 'a, b ,c', ['a', 'b', 'c']],
    ['empty parts', 'a,, ,b', ['a', 'b']],
    ['duplicates ignoring case (first spelling wins)', ['Küche', 'küche', 'KÜCHE'], ['Küche']],
    ['nothing', undefined, []],
  ])('handles %s', (_, input, expected) => {
    expect(tagsAsList(input)).toEqual(expected);
  });
});
