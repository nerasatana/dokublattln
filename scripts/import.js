// Brings existing entries into the data folder, e.g. from a backup or an older installation.
// Usage: npm run import -- <folder>
//   <folder> = a data folder or a backup of one (with entries/, photos/, attachments/, trash/).
//   Folders with the old German names (eintraege/, originale/, anhaenge/, papierkorb/) work too.
// Files that already exist are never overwritten. A tag-groups.yaml from the source replaces the
// current one; the current one is kept as tag-groups.yaml.bak.

import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../server/config.js';
import { copyTree } from './copyTree.js';

const FOLDERS = {
  entries: ['entries', 'eintraege'],
  photos: ['photos', 'originale'],
  attachments: ['attachments', 'anhaenge'],
  trash: ['trash', 'papierkorb'],
};
const exists = (p) =>
  fs.access(p).then(
    () => true,
    () => false,
  );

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
    const { copied, skipped } = await copyTree(from, config.dirs[target]);
    total += copied;
    console.log(
      `${name}/ → ${target}/: ${copied} kopiert${skipped ? `, ${skipped} schon vorhanden (übersprungen)` : ''}`,
    );
  }
}

const groupsFrom = path.join(source, 'tag-groups.yaml');
if (await exists(groupsFrom)) {
  const groupsTo = path.join(config.dataPath, 'tag-groups.yaml');
  const current = await fs.readFile(groupsTo, 'utf8').catch(() => null);
  if (current === (await fs.readFile(groupsFrom, 'utf8'))) {
    console.log('tag-groups.yaml ist bereits dieselbe.');
  } else {
    if (current !== null) await fs.copyFile(groupsTo, `${groupsTo}.bak`);
    await fs.copyFile(groupsFrom, groupsTo);
    console.log(
      `tag-groups.yaml übernommen${current !== null ? ' (die bisherige liegt als tag-groups.yaml.bak daneben)' : ''}.`,
    );
  }
}

if (!total) console.log('Keine neuen Dateien gefunden.');
else
  console.log(`Fertig: ${total} Dateien nach ${config.dataPath}. Server neu starten oder "npm run reindex" ausführen.`);
