// Full-text search: query building, the shared search rules and the filters.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildFtsQuery, editDistance } from '../../server/db.js';
import { startTestServer } from '../helpers/testServer.js';
import { entryInput } from '../helpers/factories.js';
import { SEARCH_CASES } from '../fixtures/searchCases.js';

describe('buildFtsQuery', () => {
  it.each([
    ['one word', 'Gerät', '"Gerät"*'],
    ['several words', 'gerät wartung', '"gerät"* "wartung"*'],
    ['FTS syntax is dropped (no injection)', 'a" OR b* NOT (c)', '"a"* "OR"* "b"* "NOT"* "c"*'],
    ['punctuation only', '!?-', ''],
    ['at most 10 words', 'a b c d e f g h i j k l', '"a"* "b"* "c"* "d"* "e"* "f"* "g"* "h"* "i"* "j"*'],
  ])('%s', (_, input, expected) => {
    expect(buildFtsQuery(input)).toBe(expected);
  });
});

describe('editDistance', () => {
  it.each([
    ['same word', 'lager', 'lager', 0],
    ['one letter missing', 'sterilsator', 'sterilisator', 1],
    ['one letter wrong', 'gerat', 'gerit', 1],
    ['swapped neighbours count once', 'fitler', 'filter', 1],
    ['two changes', 'tonne', 'toner', 2],
  ])('%s', (_, a, b, expected) => {
    expect(editDistance(a, b)).toBe(expected);
  });
});

describe('search through the API', () => {
  let server;
  let api;
  const ids = new Map(); // case index → entry id
  const search = async (query = '') => (await api.get(`/search?${query}`)).data.results.map((r) => r.id);

  beforeAll(async () => {
    server = await startTestServer();
    api = server.api;
    // One entry per shared case: the text in the description, a neutral title
    for (const [i, c] of SEARCH_CASES.entries()) {
      const { data } = await api.post('/entries', entryInput({ title: `Q${i}`, description: c.text }));
      ids.set(i, data.id);
    }
  });
  afterAll(() => server.close());

  // Same rows as the highlighting test in the browser (test/client/highlight.test.js)
  it.each(SEARCH_CASES.map((c, i) => [c.rule, c.query, c.found, i]))('%s: "%s" → found: %s', async (_, q, found, i) => {
    const results = await search(`q=${encodeURIComponent(q)}`);
    expect(results.includes(ids.get(i))).toBe(found);
  });

  it('needs every word when searching for several', async () => {
    const { data: both } = await api.post('/entries', entryInput({ description: 'Toner und Papier bestellen' }));
    const { data: one } = await api.post('/entries', entryInput({ description: 'Nur Papier bestellen' }));
    const results = await search('q=toner%20papier');

    expect(results).toContain(both.id);
    expect(results).not.toContain(one.id);
  });

  it('also finds title words inside compound words', async () => {
    const { data } = await api.post('/entries', entryInput({ title: 'Telefonnummern', description: 'Liste' }));
    expect(await search('q=nummern')).toContain(data.id);
  });

  it('filters by category and tag', async () => {
    const { data: a } = await api.post('/entries', entryInput({ category: 'Notfall', tags: ['Filter-A'] }));
    const { data: b } = await api.post('/entries', entryInput({ category: 'Kontakt', tags: ['Filter-B'] }));

    expect(await search('category=Notfall')).toContain(a.id);
    expect(await search('category=Notfall')).not.toContain(b.id);
    expect(await search('tag=filter-b')).toEqual([b.id]); // tags ignore case
  });

  it('filters by creation period (from inclusive, to exclusive)', async () => {
    const { data } = await api.post('/entries', entryInput({ title: 'Zeitraum-Test' }));
    const created = new Date(data.created);
    const at = (ms) => encodeURIComponent(new Date(created.getTime() + ms).toISOString());
    const DAY = 24 * 60 * 60 * 1000;

    expect(await search(`q=Zeitraum&from=${at(-DAY)}&to=${at(DAY)}`)).toContain(data.id);
    expect(await search(`q=Zeitraum&from=${at(0)}`)).toContain(data.id);
    expect(await search(`q=Zeitraum&to=${at(0)}`)).not.toContain(data.id);
    expect(await search(`q=Zeitraum&from=${at(DAY)}`)).not.toContain(data.id);
    // Without search text the period alone is a filter too
    expect(await search(`from=${at(0)}&to=${at(1)}`)).toEqual([data.id]);
  });

  it('rejects an invalid date', async () => {
    expect((await api.get('/search?from=gestern')).status).toBe(400);
  });

  describe('misspelled words', () => {
    let entry;
    const searchFor = async (q) => (await api.get(`/search?q=${encodeURIComponent(q)}`)).data;

    beforeAll(async () => {
      ({ data: entry } = await api.post(
        '/entries',
        entryInput({ title: 'Ultraschallreiniger', description: 'Kalibrierung jährlich, Filter und Tee' }),
      ));
    });

    it.each([
      ['a missing letter', 'Ultraschalreiniger', 'Ultraschallreiniger'],
      ['swapped letters', 'Kalibreirung', 'Kalibrierung'],
      ['swapped letters in a short word (one typo allowed)', 'Fitler', 'Filter'],
      ['a typo in a word beginning', 'Ultrschall', 'Ultraschallreiniger'],
      ['only the unknown word of several', 'Kalibreirung jährlich', 'Kalibrierung jährlich'],
    ])('are corrected: %s', async (_, q, corrected) => {
      const data = await searchFor(q);
      expect(data.corrected).toBe(corrected);
      expect(data.results.map((r) => r.id)).toContain(entry.id);
    });

    it('are not corrected when the search finds something', async () => {
      const data = await searchFor('Ultraschallreiniger');
      expect(data.corrected).toBeUndefined();
    });

    it('are not corrected when nothing is close enough', async () => {
      const data = await searchFor('Xylophon');
      expect(data).toEqual({ results: [], truncated: false });
    });

    it('leave words under 4 letters as they are (too many look-alikes)', async () => {
      expect((await searchFor('Tef')).corrected).toBeUndefined();
    });
  });

  it('rejects an unknown category', async () => {
    expect((await api.get('/search?category=Erfunden')).status).toBe(400);
  });

  it('escapes HTML in the snippet and only adds its own <mark>', async () => {
    await api.post('/entries', entryInput({ description: 'Achtung <script>alert(1)</script> Sicherung' }));
    const { data } = await api.get('/search?q=Sicherung');
    const snippet = data.results[0].snippet;

    expect(snippet).toContain('&lt;script&gt;');
    expect(snippet).not.toContain('<script>');
    expect(snippet).toContain('<mark>Sicherung</mark>');
  });
});
