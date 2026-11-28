// Copies the sample entries from sample-data/ into the data folder – only if it has no entries yet.
// Usage: npm run seed

import fs from 'node:fs/promises';
import path from 'node:path';
import { config, projectRoot } from '../server/config.js';
import { copyTree } from './copyTree.js';

const SAMPLE_DIR = path.join(projectRoot, 'sample-data');

const existing = (await fs.readdir(config.dirs.entries).catch(() => [])).filter((f) => f.endsWith('.md'));
if (existing.length) {
  console.log(`Der Datenordner enthält schon ${existing.length} Einträge (${config.dataPath}) – nichts kopiert.`);
  process.exit(0);
}

let copied = 0;
for (const dir of ['entries', 'photos', 'attachments']) {
  const result = await copyTree(path.join(SAMPLE_DIR, dir), config.dirs[dir]);
  copied += result.copied;
}
console.log(`${copied} Beispieldateien nach ${config.dataPath} kopiert.`);
console.log('Beim nächsten Serverstart (oder mit "npm run reindex") erscheinen sie in der Suche.');
