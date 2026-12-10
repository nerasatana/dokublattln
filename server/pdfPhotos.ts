// Smaller copies of the 300 dpi scans for the PDF exports: 2000 px long side + JPEG 80 stays readable
// at ~1/7 of the size. Cached in data/cache/pdf-photos, rebuilt when the original changes.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { Stats } from 'node:fs';
import sharp from 'sharp';
import { config } from './config.ts';
import { errorMessage } from './errors.ts';

const MAX_SIDE = 2000;
const QUALITY = 80;
const CACHE_DIR = path.join(config.dataPath, 'cache', 'pdf-photos');

// Many photos one after the other: keep libvips' own cache small, the files are cached on disk.
sharp.cache(false);

const originalPath = (file: string) => path.join(config.dirs.photos, file);

const originalName = (cacheName: string): string | null => {
  return cacheName.match(/^(.+)-\d+-\d+\.jpg$/)?.[1] ?? null;
};

// Cache name contains size and mtime of the original → a replaced original gets a new copy.
const cachePath = (file: string, stat: Stats): string => {
  return path.join(CACHE_DIR, `${path.parse(file).name}-${stat.size}-${Math.round(stat.mtimeMs)}.jpg`);
};

const pending = new Map<string, Promise<string>>(); // two requests for the same photo build it once

export const pdfPhotoPath = async (file: string): Promise<string | null> => {
  const stat = await fsp.stat(originalPath(file)).catch(() => null);
  if (!stat) return null;
  const target = cachePath(file, stat);
  if (fs.existsSync(target)) return target;

  if (!pending.has(target)) {
    const job = (async () => {
      await fsp.mkdir(CACHE_DIR, { recursive: true });
      const data = await sharp(originalPath(file))
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' }) // transparent PNG → white instead of black
        .jpeg({ quality: QUALITY, mozjpeg: true })
        .toBuffer();
      const temp = `${target}.${process.pid}.tmp`;
      await fsp.writeFile(temp, data);
      await fsp.rename(temp, target);
      const base = path.parse(file).name;
      for (const name of await fsp.readdir(CACHE_DIR)) {
        if (originalName(name) === base && path.join(CACHE_DIR, name) !== target) {
          await fsp.rm(path.join(CACHE_DIR, name), { force: true }).catch(() => {});
        }
      }
      return target;
    })().finally(() => pending.delete(target));
    pending.set(target, job);
  }
  return pending.get(target) ?? null;
};

export const pdfPhotoBuffer = async (file: string): Promise<Buffer | null> => {
  try {
    const p = await pdfPhotoPath(file);
    return p ? await fsp.readFile(p) : null;
  } catch (err) {
    console.error(`PDF photo ${file} could not be compressed, using the original:`, errorMessage(err));
    return fsp.readFile(originalPath(file)).catch(() => null);
  }
};

export const pdfPhotoSizeEstimate = async (file: string): Promise<number> => {
  const stat = await fsp.stat(originalPath(file)).catch(() => null);
  if (!stat) return 0;
  const cached = await fsp.stat(cachePath(file, stat)).catch(() => null);
  return cached ? cached.size : Math.round(stat.size * 0.14); // measured: 278 MB → 38 MB
};

// Builds missing copies in the background, one at a time, so the first export is fast too.
export const warmPdfPhotoCache = async () => {
  const files = await fsp.readdir(config.dirs.photos).catch(() => []);
  let built = 0;
  for (const file of files) {
    const stat = await fsp.stat(originalPath(file)).catch(() => null);
    if (!stat?.isFile() || fs.existsSync(cachePath(file, stat))) continue;
    try {
      await pdfPhotoPath(file);
      built++;
    } catch (err) {
      console.error(`PDF photo ${file} could not be compressed:`, errorMessage(err));
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  if (built) console.log(`PDF photos: ${built} smaller copies prepared.`);
};

export const prunePdfPhotoCache = async () => {
  const names = await fsp.readdir(CACHE_DIR).catch(() => []);
  const originals = new Set((await fsp.readdir(config.dirs.photos).catch(() => [])).map((f) => path.parse(f).name));
  for (const name of names) {
    if (name.endsWith('.tmp')) continue; // may be being written right now
    const base = originalName(name);
    if (!base || !originals.has(base)) await fsp.rm(path.join(CACHE_DIR, name), { force: true }).catch(() => {});
  }
};
