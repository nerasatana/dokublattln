import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setTask, taskPositions } from '#shared/markdown.ts';
import { startTestServer, type TestApi, type TestServer } from '../helpers/testServer.ts';
import type { Entry } from '#shared/types.ts';
import { dataDir } from '../helpers/dataFolder.ts';
import { entryInput } from '../helpers/factories.ts';

describe('setTask', () => {
  it.each([
    ['ticks a checkbox', '- [ ] a\n- [ ] b', 1, true, '- [ ] a\n- [x] b'],
    ['unticks one, also written as [X]', '- [X] a', 0, false, '- [ ] a'],
    ['counts nested items in display order', '- [ ] a\n  - [ ] b\n- [ ] c', 1, true, '- [ ] a\n  - [x] b\n- [ ] c'],
    ['counts numbered lists and quotes', '1. [ ] a\n\n> - [ ] b', 1, true, '1. [ ] a\n\n> - [x] b'],
    ['ignores "[ ]" in normal text', 'Text [ ] davor\n\n- [ ] a', 0, true, 'Text [ ] davor\n\n- [x] a'],
    ['ignores "[ ]" in code blocks', '```\n- [ ] code\n```\n\n- [ ] a', 0, true, '```\n- [ ] code\n```\n\n- [x] a'],
    ['works with Windows line breaks', '- [ ] a\r\n- [ ] b', 1, true, '- [ ] a\n- [x] b'],
  ])('%s', (_, text, index, checked, expected) => {
    expect(setTask(text, index, checked)).toBe(expected);
  });

  it('returns null for a checkbox that does not exist', () => {
    expect(setTask('- [ ] a', 1, true)).toBeNull();
    expect(setTask('Kein Häkchen', 0, true)).toBeNull();
  });

  it('finds as many checkboxes as the Markdown renders', () => {
    expect(taskPositions('- [ ] a\n- b\n- [x] c\n\n[ ] kein\n\n`[ ]`')).toHaveLength(2);
  });
});

describe('PUT /api/entries/:id/tasks/:index', () => {
  let server: TestServer;
  let api: TestApi;
  let entry: Entry;
  const file = () => fs.readFile(path.join(dataDir('entries'), `${entry.id}.md`), 'utf8');

  beforeAll(async () => {
    server = await startTestServer();
    api = server.api;
    ({ data: entry } = await api.post('/entries', entryInput({ ocrText: '- [ ] Erstens\n- [ ] Zweitens' })));
  });
  afterAll(() => server.close());

  it('saves the tick in the Markdown file', async () => {
    const { status, data } = await api.put(`/entries/${entry.id}/tasks/1`, { checked: true });

    expect(status).toBe(200);
    expect(data.ocrText).toBe('- [ ] Erstens\n- [x] Zweitens');
    expect(await file()).toContain('- [x] Zweitens');
  });

  it('answers 409 when the checkbox does not exist (anymore)', async () => {
    expect((await api.put(`/entries/${entry.id}/tasks/5`, { checked: true })).status).toBe(409);
  });

  it.each([
    ['a negative index', '-1', { checked: true }],
    ['no number', 'abc', { checked: true }],
    ['checked missing', '0', {}],
  ])('rejects %s', async (_, index, body) => {
    expect((await api.put(`/entries/${entry.id}/tasks/${index}`, body)).status).toBe(400);
  });
});
