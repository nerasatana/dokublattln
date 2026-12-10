import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildFtsQuery, editDistance } from '../../server/db.ts';
import { startTestServer, type TestApi, type TestServer } from '../helpers/testServer.ts';
import { entryInput } from '../helpers/factories.ts';
import { SEARCH_CASES } from '../fixtures/searchCases.ts';
import type { Entry } from '#shared/types.ts';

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
  let server: TestServer;
  let api: TestApi;
  const ids = new Map<number, string>();
  const search = async (query = '') => (await api.get(`/search?${query}`)).data.results.map((r) => r.id);

  beforeAll(async () => {
    server = await startTestServer();
    api = server.api;
    for (const [i, c] of SEARCH_CASES.entries()) {
      const { data } = await api.post('/entries', entryInput({ title: `Q${i}`, description: c.text }));
      ids.set(i, data.id);
    }
  });
  afterAll(() => server.close());

  // Same rows as test/client/highlight.test.ts
  it.each(SEARCH_CASES.map((c, i) => [c.rule, c.query, c.found, i]))('%s: "%s" → found: %s', async (_, q, found, i) => {
    const results = await search(`q=${encodeURIComponent(q)}`);
    expect(results.includes(ids.get(i)!)).toBe(found);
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
    expect(await search('tag=filter-b')).toEqual([b.id]);
  });

  describe('misspelled words', () => {
    let entry: Entry;
    const searchFor = async (q: string) => (await api.get(`/search?q=${encodeURIComponent(q)}`)).data;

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
