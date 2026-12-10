import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer, type TestServer, type TestApi } from '../helpers/testServer.ts';
import { dataDir, dataPath } from '../helpers/dataFolder.ts';
import { entryInput } from '../helpers/factories.ts';
import type { Category } from '#shared/types.ts';

let server: TestServer;
let api: TestApi;
beforeAll(async () => {
  server = await startTestServer();
  api = server.api;
});
afterAll(() => server.close());

const categoryUrl = (name: string, moveTo?: string): `/categories/${string}` =>
  `/categories/${encodeURIComponent(name)}${moveTo ? `?moveTo=${encodeURIComponent(moveTo)}` : ''}`;
const names = async () => (await api.get('/categories')).data.map((c) => c.name);
const storedFile = async (): Promise<Category[]> =>
  JSON.parse(await fs.readFile(path.join(dataPath(), 'categories.json'), 'utf8'));
const markdownOf = (id: string, folder = 'entries') => fs.readFile(path.join(dataDir(folder), `${id}.md`), 'utf8');
const searchIds = async (query: string) => (await api.get(`/search?${query}`)).data.results.map((r) => r.id);

const newEntry = async (category: string, title = 'Eintrag') => {
  const { status, data } = await api.post('/entries', entryInput({ title, category }));
  expect(status).toBe(201);
  return data;
};

describe('categories file', () => {
  it('starts with the default categories, Sonstiges as default', async () => {
    const list = (await api.get('/categories')).data;
    expect(list.map((c) => c.name)).toEqual(['Ablauf', 'Gerät', 'Hygiene', 'Kontakt', 'Notfall', 'Sonstiges']);
    expect(list.find((c) => c.isDefault)?.name).toBe('Sonstiges');
    expect(list[1]).toMatchObject({ icon: 'wrench', tone: 'blue', count: 0 });
    expect((await storedFile()).length).toBe(6);
  });
});

describe('create', () => {
  it('adds a category that can be used for entries at once', async () => {
    const { status, data } = await api.post('/categories', { name: '  Labor  ', icon: 'syringe', tone: 'green' });
    expect(status).toBe(201);
    expect(data.find((c) => c.name === 'Labor')).toMatchObject({ icon: 'syringe', tone: 'green', isDefault: false });

    const entry = await newEntry('Labor', 'Blutabnahme');
    expect(await searchIds('category=Labor')).toEqual([entry.id]);
  });

  it.each([
    [{ name: '' }, 400, { code: 'category.nameMissing' }],
    [{ name: '   ' }, 400, { code: 'category.nameMissing' }],
    [{ name: 'x'.repeat(41) }, 400, { code: 'name.tooLong', params: { max: 40 } }],
    [{ name: 'gerät' }, 409, { code: 'category.exists', params: { name: 'Gerät' } }],
    [{ name: 'Neu', icon: 'rocket' }, 400, { code: 'name.iconInvalid' }],
    [{ name: 'Neu', tone: 'pink' }, 400, { code: 'name.toneInvalid' }],
  ])('rejects %j', async (body, status, error) => {
    const response = await api.post('/categories', body);
    expect(response.status).toBe(status);
    expect(response.data.error).toEqual(error);
  });
});

describe('rename', () => {
  it('updates every entry that uses the category – files, search and trash', async () => {
    await api.post('/categories', { name: 'Küche', icon: 'package', tone: 'orange' });
    const kept = await newEntry('Küche', 'Kühlschrank');
    const trashed = await newEntry('Küche', 'Alter Herd');
    await api.delete(`/entries/${trashed.id}`);

    const { status, data } = await api.put(categoryUrl('Küche'), { name: 'Teeküche', tone: 'red' });
    expect(status).toBe(200);
    expect(data.find((c) => c.name === 'Teeküche')).toMatchObject({ icon: 'package', tone: 'red', count: 1 });
    expect(await names()).not.toContain('Küche');

    expect(await markdownOf(kept.id)).toMatch(/^category: Teeküche$/m);
    expect((await api.get(`/entries/${kept.id}`)).data.updated).toBe(kept.updated);
    expect(await searchIds('category=Teeküche')).toEqual([kept.id]);
    expect(await markdownOf(trashed.id, 'trash')).toMatch(/^category: Teeküche$/m);
  });

  it('allows changing only the case of the name', async () => {
    await api.post('/categories', { name: 'empfang' });
    expect((await api.put(categoryUrl('empfang'), { name: 'Empfang' })).status).toBe(200);
    expect(await names()).toContain('Empfang');
  });

  it('can rename the default category, which stays the default', async () => {
    const { data } = await api.put(categoryUrl('Sonstiges'), { name: 'Allgemeines' });
    expect(data.find((c) => c.isDefault)?.name).toBe('Allgemeines');
    expect((await storedFile()).find((c) => c.isDefault)?.name).toBe('Allgemeines');
    await api.put(categoryUrl('Allgemeines'), { name: 'Sonstiges' });
  });

  it('rejects a name that already exists and unknown categories', async () => {
    expect((await api.put(categoryUrl('Notfall'), { name: 'HYGIENE' })).status).toBe(409);
    expect((await api.put(categoryUrl('Gibtsnicht'), { name: 'Neu' })).status).toBe(404);
  });
});

describe('delete', () => {
  it('deletes an unused category without asking for a target', async () => {
    await api.post('/categories', { name: 'Leer' });
    expect((await api.delete(categoryUrl('Leer'))).status).toBe(200);
    expect(await names()).not.toContain('Leer');
  });

  it('needs a target while entries use it, then moves them', async () => {
    await api.post('/categories', { name: 'Alt' });
    const entry = await newEntry('Alt', 'Umzug');

    const refused = await api.delete(categoryUrl('Alt'));
    expect(refused.status).toBe(400);
    expect(refused.data.error).toEqual({ code: 'category.moveTargetMissing' });
    expect((await api.delete(categoryUrl('Alt', 'Alt'))).status).toBe(400);
    expect((await api.delete(categoryUrl('Alt', 'Gibtsnicht'))).status).toBe(400);

    expect((await api.delete(categoryUrl('Alt', 'Notfall'))).status).toBe(200);
    expect(await names()).not.toContain('Alt');
    expect(await markdownOf(entry.id)).toMatch(/^category: Notfall$/m);
    expect(await searchIds('category=Notfall')).toContain(entry.id);
  });

  it('never deletes the default category', async () => {
    const response = await api.delete(categoryUrl('Sonstiges'));
    expect(response.status).toBe(400);
    expect(response.data.error).toEqual({ code: 'category.defaultNotDeletable' });
    expect(await names()).toContain('Sonstiges');
  });

  it('files a restored entry under the default category if its category is gone', async () => {
    await api.post('/categories', { name: 'Vergänglich' });
    const entry = await newEntry('Vergänglich', 'Zurück aus dem Papierkorb');
    await api.delete(`/entries/${entry.id}`);
    // Written by hand: the entry in the trash keeps a category that no longer exists
    const file = path.join(dataDir('trash'), `${entry.id}.md`);
    await fs.writeFile(file, (await fs.readFile(file, 'utf8')).replace('category: Vergänglich', 'category: Weg'));

    const { data } = await api.post(`/trash/${entry.id}/restore`);
    expect(data.category).toBe('Sonstiges');
    expect(await markdownOf(entry.id)).toMatch(/^category: Sonstiges$/m);
  });
});

describe('search filter', () => {
  it('rejects unknown categories', async () => {
    expect((await api.get('/search?category=Gibtsnicht')).status).toBe(400);
  });
});
