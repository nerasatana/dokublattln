// The script runs as its own process, like `npm run seed`, on subfolders of the temp data folder.

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { dataPath, projectRoot, sampleDataPath } from '../helpers/dataFolder.ts';

const run = promisify(execFile);
const samples = (await fs.readdir(path.join(sampleDataPath, 'entries'))).filter((f) => f.endsWith('.md')).sort();

let folderCount = 0;
const dataFolder = async (files: Record<string, string> = {}) => {
  const dir = path.join(dataPath(), `seed-${++folderCount}`);
  for (const [name, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await fs.writeFile(path.join(dir, name), content);
  }
  return dir;
};

const seed = async (dir: string) => {
  const { stdout } = await run(process.execPath, ['--import', 'tsx', 'scripts/seed.ts'], {
    cwd: projectRoot,
    env: { ...process.env, DOKU_DATA: dir },
  });
  return stdout;
};

const entriesIn = async (dir: string) => (await fs.readdir(path.join(dir, 'entries')).catch(() => [])).sort();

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
