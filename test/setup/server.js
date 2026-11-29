// Runs before every server test file. The server modules read DOKU_DATA once when they are imported,
// so the temp data folder must be set here – before any server code is loaded. Real data is never touched.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dokublattln-test-'));
process.env.DOKU_DATA = dataPath;

afterAll(async () => {
  // Release the SQLite file first, otherwise Windows can't delete the folder
  const { closeDb } = await import('../../server/db.js');
  closeDb();
  fs.rmSync(dataPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
