// npm run seed: copies missing sample entries – but never mixes them with real entries.
// The script runs as its own process, like `npm run seed`, on subfolders of the temp data folder.

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { dataPath, projectRoot, sampleDataPath } from '../helpers/dataFolder.js';

const run = promisify(execFile);
const samples = (await fs.readdir(path.join(sampleDataPath, 'entries'))).filter((f) => f.endsWith('.md')).sort();

let folderCount = 0;
/** A fresh data folder; files: { 'entries/x.md': 'content' } */
async function dataFolder(files = {}) {
  const dir = path.join(dataPath(), `seed-${++folderCount}`);
  for (const [name, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await fs.writeFile(path.join(dir, name), content);
  }
  return dir;
}

async function seed(dir) {
  const { stdout } = await run(process.execPath, ['scripts/seed.js'], {
    cwd: projectRoot,
    env: { ...process.env, DOKU_DATA: dir },
  });
  return stdout;
}

const entriesIn = async (dir) => (await fs.readdir(path.join(dir, 'entries')).catch(() => [])).sort();

describe('npm run seed', () => {
  it('copies all sample entries into an empty folder', async () => {
    const dir = await dataFolder();
    expect(await seed(dir)).toMatch(/kopiert/);
    expect(await entriesIn(dir)).toEqual(samples);
  });

  it('adds missing samples when the folder only holds samples', async () => {
    const existing = samples[0];
    const dir = await dataFolder({ [`entries/${existing}`]: 'unchanged' });
    await seed(dir);

    expect(await entriesIn(dir)).toEqual(samples);
    // never overwrites
    expect(await fs.readFile(path.join(dir, 'entries', existing), 'utf8')).toBe('unchanged');
  });

  it('has nothing to do the second time', async () => {
    const dir = await dataFolder();
    await seed(dir);
    expect(await seed(dir)).toMatch(/nichts zu tun/);
  });

  it('copies nothing as soon as there is an own entry', async () => {
    const dir = await dataFolder({ 'entries/20261129-120000-eign.md': 'eigener Eintrag' });
    expect(await seed(dir)).toMatch(/eigenen Eintrag/);
    expect(await entriesIn(dir)).toEqual(['20261129-120000-eign.md']);
  });
});
