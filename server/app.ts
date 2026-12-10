// The Express app without side effects (no listen, no OCR start) – used by index.ts and by the tests.

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { router, apiErrorHandler } from './routes.ts';
import { localOnly } from './localOnly.ts';

export const createApp = ({ distDir }: { distDir?: string } = {}) => {
  const app = express();
  app.disable('x-powered-by');
  app.use(localOnly);
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', router, apiErrorHandler);

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }
  return app;
};
