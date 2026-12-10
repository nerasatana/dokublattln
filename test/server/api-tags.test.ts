import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer, type TestServer, type TestApi } from '../helpers/testServer.ts';
import { dataDir, dataPath } from '../helpers/dataFolder.ts';
import { entryInput } from '../helpers/factories.ts';

let server: TestServer;
let api: TestApi;
beforeAll(async () => {
  server = await startTestServer();
  api = server.api;
});
afterAll(() => server.close());

const tagUrl = (tag: string, replaceWith?: string): `/tags/${string}` =>
  `/tags/${encodeURIComponent(tag)}${replaceWith ? `?replaceWith=${encodeURIComponent(replaceWith)}` : ''}`;
const allTags = async () => (await api.get('/tags')).data;
const tagsOf = async (id: string) => (await api.get(`/entries/${id}`)).data.tags;
const groupsFile = () => fs.readFile(path.join(dataPath(), 'tag-groups.yaml'), 'utf8');
const trashMarkdown = (id: string) => fs.readFile(path.join(dataDir('trash'), `${id}.md`), 'utf8');

const newEntry = async (tags: string[], title = 'Eintrag') => {
  const { status, data } = await api.post('/entries', entryInput({ title, tags }));
  expect(status).toBe(201);
  return data;
};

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
    [{ name: '' }, 400, { code: 'tag.nameMissing' }],
    [{ name: 'a,b' }, 400, { code: 'tag.comma' }],
    [{ name: 'LABOR' }, 409, { code: 'tag.exists', params: { tag: 'Labor' } }],
  ])('rejects %j', async (body, status, error) => {
    const response = await api.post('/tags', body);
    expect(response.status).toBe(status);
    expect(response.data.error).toEqual(error);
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
    [{ name: '' }, 400, { code: 'tag.nameMissing' }],
    [{ name: 'a, b' }, 400, { code: 'tag.comma' }],
    [{ name: 'x'.repeat(51) }, 400, { code: 'tag.tooLong', params: { max: 50 } }],
  ])('rejects %j', async (body, status, error) => {
    await newEntry(['Bleibt']);
    const response = await api.put(tagUrl('Bleibt'), body);
    expect(response.status).toBe(status);
    expect(response.data.error).toEqual(error);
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
    expect(refused.data.error?.code).toBe('tag.replacementMissing');
    expect((await api.delete(tagUrl('Einsam', 'einsam'))).status).toBe(400);

    expect((await api.delete(tagUrl('Einsam', 'Allgemein'))).status).toBe(200);
    expect(await tagsOf(alone.id)).toEqual(['Allgemein']);
    expect(await tagsOf(other.id)).toEqual(['Gesellig']);
  });
});

describe('tag groups', () => {
  const groupUrl = (name: string): `/tag-groups/${string}` => `/tag-groups/${encodeURIComponent(name)}`;
  const groupOf = async (tag: string) =>
    (await api.get('/tag-groups')).data.find((g) => g.tags.some((t) => t.tag === tag))?.name;

  it('creates a group that is listed even while empty', async () => {
    const { status, data } = await api.post('/tag-groups', { name: ' Labor & Proben ', icon: 'flask' });
    expect(status).toBe(201);
    expect(data.find((g) => g.name === 'Labor & Proben')).toEqual({ name: 'Labor & Proben', icon: 'flask', tags: [] });
    expect(await groupsFile()).toMatch(/^# Überkategorien/);
  });

  it.each([
    [{ name: '' }, 400, 'tagGroup.nameMissing'],
    [{ name: 'labor & proben' }, 409, 'tagGroup.exists'],
    [{ name: 'Weitere Tags' }, 400, 'tagGroup.nameReserved'],
    [{ name: 'Neu', icon: 'rocket' }, 400, 'name.iconInvalid'],
  ])('rejects %j', async (body, status, code) => {
    const response = await api.post('/tag-groups', body);
    expect(response.status).toBe(status);
    expect(response.data.error?.code).toBe(code);
  });

  it('moves a tag into a group, to another one and out again', async () => {
    await newEntry(['Probenversand']);
    await api.put(tagUrl('Probenversand'), { group: 'Labor & Proben' });
    expect(await groupOf('Probenversand')).toBe('Labor & Proben');
    await api.put(tagUrl('Probenversand'), { group: 'Organisation' });
    expect(await groupOf('Probenversand')).toBe('Organisation');
    expect((await groupsFile()).match(/Probenversand/g)).toHaveLength(1);
    await api.put(tagUrl('Probenversand'), { group: '' });
    expect(await groupOf('Probenversand')).toBe('Weitere Tags');
    expect((await api.put(tagUrl('Probenversand'), { group: 'Gibtsnicht' })).status).toBe(404);
  });

  it('puts a new tag straight into a group', async () => {
    await api.post('/tags', { name: 'Zentrifuge', group: 'Labor & Proben' });
    expect(await groupOf('Zentrifuge')).toBe('Labor & Proben');
  });

  it('renames a group and changes its icon, keeping its tags', async () => {
    const { data } = await api.put(groupUrl('Labor & Proben'), { name: 'Labor', icon: 'syringe' });
    expect(data.find((g) => g.name === 'Labor')).toMatchObject({ icon: 'syringe' });
    expect(await groupOf('Zentrifuge')).toBe('Labor');
    expect((await api.put(groupUrl('Gibtsnicht'), { name: 'X' })).status).toBe(404);
  });

  it('deletes a group; its tags go to "Weitere Tags"', async () => {
    expect((await api.delete(groupUrl('Labor'))).status).toBe(200);
    expect(await groupOf('Zentrifuge')).toBe('Weitere Tags');
    expect(await groupsFile()).not.toMatch(/name: Labor/);
    expect((await allTags()).map((t) => t.tag)).toContain('Zentrifuge');
  });
});

describe('delete a tag group together with its tags', () => {
  const groupUrl = (name: string): `/tag-groups/${string}` => `/tag-groups/${encodeURIComponent(name)}`;
  const del = (name: string, body?: unknown) => api.delete(groupUrl(name), body);

  it('reports the impact, needs a replacement for entries left without tags, then deletes all', async () => {
    await api.post('/tag-groups', { name: 'Altlasten', icon: 'file' });
    for (const t of ['Fax', 'Telex']) await api.post('/tags', { name: t, group: 'Altlasten' });
    const both = await newEntry(['Fax', 'Telex'], 'Nur alte Tags');
    const mixed = await newEntry(['Fax', 'Modern'], 'Gemischt');

    expect((await api.get(`${groupUrl('Altlasten')}/impact`)).data).toEqual({
      tags: 2,
      entries: 2,
      orphans: 1,
      orphanEntries: [{ id: both.id, title: 'Nur alte Tags', tags: ['Fax', 'Telex'] }],
    });

    const refused = await del('Altlasten', { deleteTags: true });
    expect(refused.status).toBe(400);
    expect(refused.data.error?.code).toBe('tag.replacementMissing');
    expect((await del('Altlasten', { deleteTags: true, replaceWith: 'telex' })).data.error?.code).toBe(
      'tag.replacementDeleted',
    );

    expect((await del('Altlasten', { deleteTags: true, replaceWith: 'Archiviert' })).status).toBe(200);
    expect(await tagsOf(both.id)).toEqual(['Archiviert']);
    expect(await tagsOf(mixed.id)).toEqual(['Modern']);
    const names = (await allTags()).map((t) => t.tag);
    expect(names).not.toContain('Fax');
    expect(names).not.toContain('Telex');
    expect(await groupsFile()).not.toMatch(/Altlasten|Telex/);
  });

  it('keeps the tags by default', async () => {
    await api.post('/tag-groups', { name: 'Behalten', icon: 'tag' });
    await api.post('/tags', { name: 'Bleibt da', group: 'Behalten' });
    expect((await del('Behalten')).status).toBe(200);
    expect((await allTags()).map((t) => t.tag)).toContain('Bleibt da');
  });

  it('rejects unknown groups', async () => {
    expect((await api.get(`${groupUrl('Gibtsnicht')}/impact`)).status).toBe(404);
    expect((await del('Gibtsnicht', { deleteTags: true })).status).toBe(404);
  });
});
