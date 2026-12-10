import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const sampleDataPath = path.join(projectRoot, 'sample-data');

/** Path of the temp data folder; refuses anything outside the system temp folder. */
export const dataPath = () => {
  const dir = process.env.DOKU_DATA;
  if (!dir || !path.resolve(dir).startsWith(path.resolve(os.tmpdir()))) {
    throw new Error(`Tests only run on a temp data folder, not on "${dir}".`);
  }
  return dir;
};

export const dataDir = (name: string) => path.join(dataPath(), name);

export const copySamples = async () => {
  await fs.cp(sampleDataPath, dataPath(), { recursive: true });
};

export const filesIn = async (name: string) => {
  return (await fs.readdir(dataDir(name)).catch(() => [])).sort();
};
