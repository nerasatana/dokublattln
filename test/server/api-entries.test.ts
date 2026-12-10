import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer, type TestServer, type TestApi } from '../helpers/testServer.ts';
import { dataDir } from '../helpers/dataFolder.ts';
import { entryInput } from '../helpers/factories.ts';

let server: TestServer;
let api: TestApi;
beforeAll(async () => {
  server = await startTestServer();
  api = server.api;
});
afterAll(() => server.close());

const create = async (overrides: Record<string, unknown> = {}) => {
  const { status, data } = await api.post('/entries', entryInput(overrides));
  expect(status, JSON.stringify(data)).toBe(201);
  return data;
};

describe('create and read', () => {
  it('saves a new entry as a Markdown file and returns it', async () => {
    const entry = await create({ title: 'Kaffeemaschine', tags: ['Küche'] });

    expect(entry.id).toMatch(/^\d{8}-\d{6}-[a-z0-9]{4}$/);
    const file = await fs.readFile(path.join(dataDir('entries'), `${entry.id}.md`), 'utf8');
    expect(file).toContain('title: Kaffeemaschine');

    const { status, data } = await api.get(`/entries/${entry.id}`);
    expect(status).toBe(200);
    expect(data).toMatchObject({ title: 'Kaffeemaschine', tags: ['Küche'], category: 'Sonstiges' });
  });

  it('answers invalid data with 400 and an error code', async () => {
    const { status, data } = await api.post('/entries', entryInput({ title: '' }));
    expect(status).toBe(400);
    expect(data.error).toEqual({ code: 'entry.titleMissing' });
  });

  it.each([
    ['an unknown entry', '/entries/20261128-999999-abcd', 404, 'entry.notFound'],
    ['an invalid ID', '/entries/gibtsnicht', 400, 'entry.invalidId'],
    ['an ID trying to leave the folder', '/entries/..%2F..%2Fpackage', 400, 'entry.invalidId'],
  ])('answers %s with %i', async (_, url, expected, code) => {
    const { status, data } = await api.get(url);
    expect(status).toBe(expected);
    expect(data.error?.code).toBe(code);
  });

  it('answers unknown API addresses with 404', async () => {
    expect((await api.get('/gibtsnicht')).status).toBe(404);
  });
});

describe('change', () => {
  it('updates the fields and keeps id and creation date', async () => {
    const entry = await create({ title: 'Alt' });
    const { status, data } = await api.put(`/entries/${entry.id}`, entryInput({ title: 'Neu', tags: ['x', 'y'] }));

    expect(status).toBe(200);
    expect(data).toMatchObject({ id: entry.id, title: 'Neu', tags: ['x', 'y'], created: entry.created });
    expect(data.updated >= entry.updated).toBe(true);
    expect((await api.get(`/entries/${entry.id}`)).data.title).toBe('Neu');
  });

  it('saves links separately', async () => {
    const entry = await create();
    const { data } = await api.put(`/entries/${entry.id}/links`, { links: [{ url: 'beispiel.at', label: 'B' }] });
    expect(data.links).toEqual([{ url: 'https://beispiel.at/', label: 'B' }]);
  });

  it('flags for review, counts it and completes the review', async () => {
    const entry = await create();
    const before = (await api.get('/review-count')).data.count;

    const flagged = await api.put(`/entries/${entry.id}/review`, { note: 'Bitte prüfen' });
    expect(flagged.data.review).toMatchObject({ note: 'Bitte prüfen' });
    expect((await api.get('/review-count')).data.count).toBe(before + 1);

    const done = await api.post(`/entries/${entry.id}/review/done`);
    expect(done.data.review).toBeNull();
    expect(done.data.lastReviewed).toBeTruthy();
    expect((await api.get('/review-count')).data.count).toBe(before);
  });

  it('refuses to complete a review that was never requested', async () => {
    const entry = await create();
    expect((await api.post(`/entries/${entry.id}/review/done`)).status).toBe(409);
  });
});

describe('list', () => {
  it('pages through all entries, newest first', async () => {
    await create({ title: 'Seite A' });
    await create({ title: 'Seite B' });
    const { data } = await api.get('/entries?page=1&pageSize=1');

    expect(data.entries).toHaveLength(1);
    expect(data.total).toBeGreaterThanOrEqual(2);
    expect(data.pageCount).toBe(data.total);
  });

  it('returns the first page when no page is given', async () => {
    const { data } = await api.get('/entries');
    expect(data).toMatchObject({ page: 1, pageSize: 12, sort: 'newest' });
    expect(Array.isArray(data.entries)).toBe(true);
  });
});
