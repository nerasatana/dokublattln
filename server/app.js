// The Express app without side effects (no listen, no OCR start) – used by index.js and by the tests.

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { router, apiErrorHandler } from './routes.js';

/** distDir: built frontend to serve (index.html for all other paths); omitted = API only. */
export function createApp({ distDir } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', router, apiErrorHandler);

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    // All other paths → index.html so React Router can handle them.
    app.get('/{*path}', (req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }
  return app;
}
