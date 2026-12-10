// Usage: npm run import -- <folder> (a data folder or a backup; old German folder names work too).
// Existing files are never overwritten; a source tag-groups.yaml or categories.json replaces the current one (kept as .bak).

import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../server/config.ts';
import { exists } from '../server/files.ts';
import { copyTree } from './copyTree.ts';

const FOLDERS: Record<string, string[]> = {
  entries: ['entries', 'eintraege'],
  photos: ['photos', 'originale'],
  attachments: ['attachments', 'anhaenge'],
  trash: ['trash', 'papierkorb'],
};

const source = process.argv[2] && path.resolve(process.argv[2]);
if (!source || !(await exists(source))) {
  console.error('Bitte den Quellordner angeben, z. B.: npm run import -- "D:/Sicherung/data"');
  process.exit(1);
}
if (path.resolve(source) === path.resolve(config.dataPath)) {
  console.error('Quell- und Datenordner sind derselbe Ordner – nichts zu tun.');
  process.exit(1);
}

let total = 0;
for (const [target, names] of Object.entries(FOLDERS)) {
  for (const name of names) {
    const from = path.join(source, name);
    if (!(await exists(from))) continue;
    const { copied, skipped } = await copyTree(from, config.dirs[target as keyof typeof config.dirs]);
    total += copied;
    console.log(
      `${name}/ → ${target}/: ${copied} kopiert${skipped ? `, ${skipped} schon vorhanden (übersprungen)` : ''}`,
    );
  }
}

for (const file of ['tag-groups.yaml', 'categories.json']) {
  const from = path.join(source, file);
  if (!(await exists(from))) continue;
  const to = path.join(config.dataPath, file);
  const current = await fs.readFile(to, 'utf8').catch(() => null);
  if (current === (await fs.readFile(from, 'utf8'))) {
    console.log(`${file} ist bereits dieselbe.`);
  } else {
    if (current !== null) await fs.copyFile(to, `${to}.bak`);
    await fs.copyFile(from, to);
    console.log(`${file} übernommen${current !== null ? ` (die bisherige liegt als ${file}.bak daneben)` : ''}.`);
  }
}

if (!total) console.log('Keine neuen Dateien gefunden.');
else
  console.log(`Fertig: ${total} Dateien nach ${config.dataPath}. Server neu starten oder "npm run reindex" ausführen.`);
