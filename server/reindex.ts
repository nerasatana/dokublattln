// Rebuilds index.db from the Markdown files (on every start, `npm run reindex`,
// POST /api/reindex). Missing PDF text (.txt) is regenerated along the way.

import { pathToFileURL } from 'node:url';
import { createDirs } from './config.ts';
import { migrateData } from './migrate.ts';
import { readAllEntries, readAttachmentTexts } from './entries.ts';
import { rebuildIndex, closeDb } from './db.ts';

export const reindex = async () => {
  const { entries, warnings } = await readAllEntries();
  const data = [];
  for (const entry of entries) {
    data.push({ entry, pdfTexts: await readAttachmentTexts(entry, warnings) });
  }
  rebuildIndex(data);
  return { count: entries.length, warnings };
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await migrateData();
  createDirs();
  const { count, warnings } = await reindex();
  for (const w of warnings) console.warn(`Warning: ${w}`);
  console.log(`Index rebuilt: ${count} entries.`);
  closeDb();
}
