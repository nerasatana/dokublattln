import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from '../helpers/testServer.js';
import { dataDir, dataPath } from '../helpers/dataFolder.js';
import { entryInput } from '../helpers/factories.js';

let server;
let api;
beforeAll(async () => {
  server = await startTestServer();
  api = server.api;
});
afterAll(() => server.close());

const tagUrl = (tag, replaceWith) =>
  `/tags/${encodeURIComponent(tag)}${replaceWith ? `?replaceWith=${encodeURIComponent(replaceWith)}` : ''}`;
const allTags = async () => (await api.get('/tags')).data;
const tagsOf = async (id) => (await api.get(`/entries/${id}`)).data.tags;
const groupsFile = () => fs.readFile(path.join(dataPath(), 'tag-groups.yaml'), 'utf8');
const trashMarkdown = (id) => fs.readFile(path.join(dataDir('trash'), `${id}.md`), 'utf8');

async function newEntry(tags, title = 'Eintrag') {
  const { status, data } = await api.post('/entries', entryInput({ title, tags }));
  expect(status).toBe(201);
  return data;
}

describe('tag list', () => {
  it('counts the entries that have no other tag', async () => {
    await newEntry(['Solo']);
    await newEntry(['Solo', 'Begleiter']);
    expect((await allTags()).find((t) => t.tag === 'Solo')).toEqual({ tag: 'Solo', count: 2, only: 1 });
  });
});

describe('create', () => {
  const keptFile = async () => JSON.parse(await fs.readFile(path.join(dataPath(), 'tags.json'), 'utf8'));

  it('adds a tag without entries that shows up in the lists and suggestions', async () => {
    const { status, data } = await api.post('/tags', { name: '  Labor ' });
    expect(status).toBe(201);
    expect(data.flatMap((g) => g.tags)).toContainEqual({ tag: 'Labor', count: 0, only: 0 });
    expect(await allTags()).toContainEqual({ tag: 'Labor', count: 0, only: 0 });
    expect(await keptFile()).toContain('Labor');
  });

  it('counts the entries once the tag is used, without listing it twice', async () => {
    await api.post('/tags', { name: 'Archiv' });
    await newEntry(['archiv']);
    expect((await allTags()).filter((t) => t.tag.toLowerCase() === 'archiv')).toEqual([
      { tag: 'archiv', count: 1, only: 1 },
    ]);
  });

  it.each([
    [{ name: '' }, 400, /Namen/],
    [{ name: 'a,b' }, 400, /Komma/],
    [{ name: 'LABOR' }, 409, /„Labor“ gibt es schon/],
  ])('rejects %j', async (body, status, message) => {
    const response = await api.post('/tags', body);
    expect(response.status).toBe(status);
    expect(response.data.error).toMatch(message);
  });

  it('renames and deletes a tag without entries', async () => {
    await api.post('/tags', { name: 'Entwurf' });
    expect((await api.put(tagUrl('Entwurf'), { name: 'Vorlage neu' })).status).toBe(200);
    expect(await keptFile()).toContain('Vorlage neu');
    expect(await keptFile()).not.toContain('Entwurf');

    expect((await api.delete(tagUrl('Vorlage neu'))).status).toBe(200);
    expect(await keptFile()).not.toContain('Vorlage neu');
    expect((await allTags()).map((t) => t.tag)).not.toContain('Vorlage neu');
  });
});

describe('rename', () => {
  it('changes every entry, search and trash, and keeps "updated"', async () => {
    const kept = await newEntry(['Kaffee', 'Pause'], 'Kaffeemaschine');
    const trashed = await newEntry(['kaffee'], 'Alte Kanne');
    await api.delete(`/entries/${trashed.id}`);

    const { status, data } = await api.put(tagUrl('KAFFEE'), { name: '  Kaffee  und Tee ' });
    expect(status).toBe(200);
    expect(data.flatMap((g) => g.tags).map((t) => t.tag)).toContain('Kaffee und Tee');
    expect(await tagsOf(kept.id)).toEqual(['Kaffee und Tee', 'Pause']);
    expect((await api.get(`/entries/${kept.id}`)).data.updated).toBe(kept.updated);
    expect((await api.get('/search?tag=Kaffee%20und%20Tee')).data.results.map((r) => r.id)).toEqual([kept.id]);
    expect(await trashMarkdown(trashed.id)).toMatch(/Kaffee und Tee/);
  });

  it('merges into an existing tag without duplicates', async () => {
    const both = await newEntry(['Putzen', 'Reinigen']);
    const one = await newEntry(['Putzen']);
    await api.put(tagUrl('Putzen'), { name: 'reinigen' });
    expect(await tagsOf(both.id)).toEqual(['reinigen']);
    expect(await tagsOf(one.id)).toEqual(['reinigen']);
    expect((await allTags()).filter((t) => /putzen|reinigen/i.test(t.tag))).toEqual([
      { tag: 'reinigen', count: 2, only: 2 },
    ]);
  });

  it('renames the tag in the groups file and merges it there', async () => {
    await newEntry(['Drucker']);
    await newEntry(['Störung']);
    await api.put(tagUrl('Drucker'), { name: 'Druckerei' });
    await api.put(tagUrl('Störung'), { name: 'Druckerei' });
    const file = await groupsFile();
    expect(file).toMatch(/^# Überkategorien/);
    expect(file).toMatch(/Druckerei/);
    expect(file).not.toMatch(/Drucker[,\]]|Störung/);
    expect(file.match(/Druckerei/g)).toHaveLength(1);
  });

  it.each([
    [{ name: '' }, 400, /Namen/],
    [{ name: 'a, b' }, 400, /Komma/],
    [{ name: 'x'.repeat(51) }, 400, /zu lang/],
  ])('rejects %j', async (body, status, message) => {
    await newEntry(['Bleibt']);
    const response = await api.put(tagUrl('Bleibt'), body);
    expect(response.status).toBe(status);
    expect(response.data.error).toMatch(message);
  });

  it('rejects unknown tags', async () => {
    expect((await api.put(tagUrl('Gibtsnicht'), { name: 'Neu' })).status).toBe(404);
  });
});

describe('delete', () => {
  it('removes the tag from all entries', async () => {
    const entry = await newEntry(['Weg', 'Da']);
    expect((await api.delete(tagUrl('weg'))).status).toBe(200);
    expect(await tagsOf(entry.id)).toEqual(['Da']);
    expect((await allTags()).map((t) => t.tag)).not.toContain('Weg');
  });

  it('needs a replacement while entries would be left without a tag', async () => {
    const alone = await newEntry(['Einsam']);
    const other = await newEntry(['Einsam', 'Gesellig']);

    const refused = await api.delete(tagUrl('Einsam'));
    expect(refused.status).toBe(400);
    expect(refused.data.error).toMatch(/Ersatz-Tag/);
    expect((await api.delete(tagUrl('Einsam', 'einsam'))).status).toBe(400);

    expect((await api.delete(tagUrl('Einsam', 'Allgemein'))).status).toBe(200);
    expect(await tagsOf(alone.id)).toEqual(['Allgemein']);
    expect(await tagsOf(other.id)).toEqual(['Gesellig']);
  });
});
