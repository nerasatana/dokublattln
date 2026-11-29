import path from 'node:path';
import { config, createDirs, projectRoot } from './config.js';
import { migrateData } from './migrate.js';
import { cleanInbox } from './inbox.js';
import { warmUpOcr, stopOcr } from './ocr.js';
import { createApp } from './app.js';
import { reindex } from './reindex.js';
import { closeDb } from './db.js';
import { warmPdfPhotoCache } from './pdfPhotos.js';

for (const line of await migrateData()) console.log(`Migration: ${line}`);
createDirs();
const removedCount = await cleanInbox();
if (removedCount) console.log(`Inbox: deleted ${removedCount} old upload(s).`);

// Rebuild the index on every start – this also picks up changes made directly in the files.
const { count, warnings } = await reindex();
for (const w of warnings) console.warn(`Warning: ${w}`);
console.log(`Search index: ${count} entries.`);

const app = createApp({ distDir: path.join(projectRoot, 'dist') });

const server = app.listen(config.port, config.host, () => {
  console.log(`Server running at http://${config.host}:${config.port}`);
  console.log(`Data folder: ${config.dataPath}`);
});
// Longer than the Vite proxy keeps idle connections, otherwise reused requests get reset (502).
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

setTimeout(() => warmPdfPhotoCache().catch((err) => console.error('PDF photos:', err)), 15_000).unref();

warmUpOcr()
  .then(() => console.log('OCR ready (German).'))
  .catch((err) => console.error('OCR could not be started:', err));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await stopOcr().catch(() => {});
    closeDb();
    process.exit(0);
  });
}
