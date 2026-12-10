// Precedence: environment variables (DOKU_*) > doku.config.json > defaults.
// No side effects, so vite.config.ts can import it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorMessage } from './errors.ts';
import { MAX_PHOTO_BYTES, MAX_PDF_BYTES, MAX_ATTACHMENTS, MAX_PHOTOS } from '#shared/limits.ts';

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

interface ConfigFile {
  dataPath?: string;
  port?: number;
  ocrMinConfidence?: number;
}

const readConfigFile = (): ConfigFile => {
  const file = path.join(projectRoot, 'doku.config.json');
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`doku.config.json is not valid JSON: ${errorMessage(err)}`, { cause: err });
  }
};

const configFile = readConfigFile();
const customDataPath = process.env.DOKU_DATA ?? configFile.dataPath;

const dataPath = path.resolve(projectRoot, customDataPath ?? './data');

export const config = {
  port: Number(process.env.DOKU_PORT ?? configFile.port ?? 3001),
  // Local only. A future phone upload would need this opened to the LAN.
  host: '127.0.0.1',
  dataPath,
  usesDefaultDataPath: customDataPath == null,
  dirs: {
    inbox: path.join(dataPath, 'inbox'),
    photos: path.join(dataPath, 'photos'),
    entries: path.join(dataPath, 'entries'),
    attachments: path.join(dataPath, 'attachments'),
    trash: path.join(dataPath, 'trash'),
  },
  dbFile: path.join(dataPath, 'index.db'),
  maxUploadBytes: MAX_PHOTO_BYTES,
  maxPdfBytes: MAX_PDF_BYTES,
  maxAttachments: MAX_ATTACHMENTS,
  maxPhotos: MAX_PHOTOS,
  inboxMaxAgeMs: 24 * 60 * 60 * 1000,
  // Below this OCR confidence (0–100) the text counts as unreadable. Measured: print ~90, handwriting ~25.
  ocrMinConfidence: Number(process.env.DOKU_OCR_MIN ?? configFile.ocrMinConfidence ?? 50),
};

export const createDirs = () => {
  for (const dir of Object.values(config.dirs)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};
