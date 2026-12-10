// Copies the sample entries into the data folder, never overwriting anything. Only runs while the
// data folder holds no entries of its own (empty or only sample entries).

import fs from 'node:fs/promises';
import path from 'node:path';
import { config, projectRoot } from '../server/config.ts';
import { copyTree } from './copyTree.ts';

const SAMPLE_DIR = path.join(projectRoot, 'sample-data');

const markdownFiles = async (dir: string) => (await fs.readdir(dir).catch(() => [])).filter((f) => f.endsWith('.md'));
const samples = new Set(await markdownFiles(path.join(SAMPLE_DIR, 'entries')));
const existing = await markdownFiles(config.dirs.entries);
const ownEntries = existing.filter((f) => !samples.has(f));
if (ownEntries.length) {
  console.log(
    `Der Datenordner enthält schon ${ownEntries.length === 1 ? 'einen eigenen Eintrag' : `${ownEntries.length} eigene Einträge`} ` +
      `(${config.dataPath}) – nichts kopiert, ` +
      'damit sich Beispiele nicht mit echten Daten mischen.',
  );
  process.exit(0);
}

let copied = 0;
for (const dir of ['entries', 'photos', 'attachments'] as const) {
  const result = await copyTree(path.join(SAMPLE_DIR, dir), config.dirs[dir]);
  copied += result.copied;
}
if (!copied) {
  console.log(`Alle Beispieldateien sind schon in ${config.dataPath} – nichts zu tun.`);
  process.exit(0);
}
console.log(`${copied} Beispieldateien nach ${config.dataPath} kopiert.`);
console.log('Beim nächsten Serverstart (oder mit "npm run reindex") erscheinen sie in der Suche.');
