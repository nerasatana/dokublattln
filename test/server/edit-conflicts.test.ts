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

const file = (id: string) => path.join(dataDir('entries'), `${id}.md`);

const create = async () => {
  const { data } = await api.post('/entries', entryInput({ title: 'Original', ocrText: '- [ ] eins' }));
  return data;
};

describe('PUT /api/entries/:id with a version', () => {
  it('returns the version with every entry and a new one after each save', async () => {
    const created = await create();
    const { data: loaded } = await api.get(`/entries/${created.id}`);
    expect(loaded.version).toMatch(/^[0-9a-f]{16}$/);
    expect(loaded.version).toBe(created.version);

    const { status, data: saved } = await api.put(
      `/entries/${created.id}`,
      entryInput({ title: 'Neu', version: loaded.version }),
    );
    expect(status).toBe(200);
    expect(saved.version).not.toBe(loaded.version);
    expect((await api.get(`/entries/${created.id}`)).data.version).toBe(saved.version);
  });

  it('answers 409 and changes nothing when the entry was saved in the meantime', async () => {
    const { id, version } = await create();
    await api.put(`/entries/${id}`, entryInput({ title: 'Aus Tab 1', version }));
    const before = await fs.readFile(file(id), 'utf8');

    const { status, data } = await api.put(`/entries/${id}`, entryInput({ title: 'Aus Tab 2', version }));

    expect(status).toBe(409);
    expect(data.error?.code).toBe('entry.changedElsewhere');
    expect(await fs.readFile(file(id), 'utf8')).toBe(before);
  });

  it('detects a change made by hand in the Markdown file', async () => {
    const { id, version } = await create();
    const content = await fs.readFile(file(id), 'utf8');
    await fs.writeFile(file(id), content.replace('Eine Beschreibung', 'Von Hand geändert'), 'utf8');

    expect((await api.put(`/entries/${id}`, entryInput({ version }))).status).toBe(409);
    expect(await fs.readFile(file(id), 'utf8')).toContain('Von Hand geändert');
  });

  it('detects other changes, e.g. a ticked checkbox', async () => {
    const { id, version } = await create();
    await api.put(`/entries/${id}/tasks/0`, { checked: true });

    expect((await api.put(`/entries/${id}`, entryInput({ version }))).status).toBe(409);
  });

  it('still saves without a version (scripts, older clients)', async () => {
    const { id } = await create();
    expect((await api.put(`/entries/${id}`, entryInput({ title: 'Ohne Version' }))).status).toBe(200);
  });
});
