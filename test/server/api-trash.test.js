// Deleting moves an entry to the trash; it can come back from there – or be removed for good.

import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from '../helpers/testServer.js';
import { dataDir, filesIn } from '../helpers/dataFolder.js';
import { entryInput } from '../helpers/factories.js';

let server;
let api;
beforeAll(async () => {
  server = await startTestServer();
  api = server.api;
});
afterAll(() => server.close());

async function createAndDelete(title) {
  const { data: entry } = await api.post('/entries', entryInput({ title, description: `Inhalt von ${title}` }));
  expect((await api.delete(`/entries/${entry.id}`)).status).toBe(204);
  return entry;
}

const searchIds = async (q) => (await api.get(`/search?q=${encodeURIComponent(q)}`)).data.results.map((r) => r.id);

describe('delete', () => {
  it('moves the entry to the trash: gone from search, listed in the trash', async () => {
    const entry = await createAndDelete('Wegwerfeintrag');

    expect((await api.get(`/entries/${entry.id}`)).status).toBe(404);
    expect(await searchIds('Wegwerfeintrag')).not.toContain(entry.id);
    expect(await filesIn('trash')).toContain(`${entry.id}.md`);

    const trash = (await api.get('/trash')).data;
    expect(trash.entries.find((e) => e.id === entry.id)).toMatchObject({ title: 'Wegwerfeintrag' });
  });
});

describe('restore', () => {
  it('brings the entry back, findable again', async () => {
    const entry = await createAndDelete('Zurückholen');
    const { status } = await api.post(`/trash/${entry.id}/restore`);

    expect(status).toBe(200);
    expect((await api.get(`/entries/${entry.id}`)).data.title).toBe('Zurückholen');
    expect(await searchIds('Zurückholen')).toContain(entry.id);
    expect(await filesIn('trash')).not.toContain(`${entry.id}.md`);
  });

  it('refuses to overwrite an entry with the same ID', async () => {
    const entry = await createAndDelete('Doppelt');
    // An entry with this ID exists again (e.g. copied back by hand)
    await fs.copyFile(path.join(dataDir('trash'), `${entry.id}.md`), path.join(dataDir('entries'), `${entry.id}.md`));

    expect((await api.post(`/trash/${entry.id}/restore`)).status).toBe(409);
    expect(await filesIn('trash')).toContain(`${entry.id}.md`);
  });

  it('answers 404 for an entry that is not in the trash', async () => {
    expect((await api.post('/trash/20261128-999999-abcd/restore')).status).toBe(404);
  });
});

describe('remove for good', () => {
  it('deletes a single trash entry permanently', async () => {
    const entry = await createAndDelete('Endgültig');
    expect((await api.delete(`/trash/${entry.id}`)).status).toBe(200);

    expect(await filesIn('trash')).not.toContain(`${entry.id}.md`);
    expect((await api.post(`/trash/${entry.id}/restore`)).status).toBe(404);
  });

  it('empties the whole trash', async () => {
    await createAndDelete('Rest 1');
    await createAndDelete('Rest 2');
    await api.delete('/trash');

    expect((await api.get('/trash')).data.entries).toEqual([]);
  });
});
