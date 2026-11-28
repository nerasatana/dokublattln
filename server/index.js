// Entry point. `npm start` additionally serves the built frontend from dist/.

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config, createDirs, projectRoot } from './config.js';
import { migrateData } from './migrate.js';
import { cleanInbox } from './inbox.js';
import { warmUpOcr, stopOcr } from './ocr.js';
import { router, apiErrorHandler } from './routes.js';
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

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.use('/api', router, apiErrorHandler);

const distDir = path.join(projectRoot, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  // All other paths → index.html so React Router can handle them.
  app.get('/{*path}', (req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

const server = app.listen(config.port, config.host, () => {
  console.log(`Server running at http://${config.host}:${config.port}`);
  console.log(`Data folder: ${config.dataPath}`);
});
// The Vite proxy (dev) keeps idle connections open and reuses them. If the server closed an idle
// connection at the same moment (Node default: after 5 s – the same as the client side), the
// reused request was reset and Vite answered 502. Keep idle connections open longer than clients do.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

// Smaller photo copies for the PDF export – a little later, after OCR startup and the first requests.
setTimeout(() => warmPdfPhotoCache().catch((err) => console.error('PDF photos:', err)), 15_000).unref();

// Start the OCR worker in the background – only report errors, don't crash.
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
