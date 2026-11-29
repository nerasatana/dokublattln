// The temp data folder of the current test file (created in test/setup/server.js).

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const sampleDataPath = path.join(projectRoot, 'sample-data');

/** Path of the temp data folder; refuses anything outside the system temp folder. */
export function dataPath() {
  const dir = process.env.DOKU_DATA;
  if (!dir || !path.resolve(dir).startsWith(path.resolve(os.tmpdir()))) {
    throw new Error(`Tests only run on a temp data folder, not on "${dir}".`);
  }
  return dir;
}

/** entries, photos, … inside the temp data folder */
export const dataDir = (name) => path.join(dataPath(), name);

/** Copies the sample entries (sample-data/) into the temp data folder. */
export async function copySamples() {
  await fs.cp(sampleDataPath, dataPath(), { recursive: true });
}

/** Names of the files in a folder of the data folder (e.g. 'entries', 'trash'); [] if it doesn't exist. */
export async function filesIn(name) {
  return (await fs.readdir(dataDir(name)).catch(() => [])).sort();
}
