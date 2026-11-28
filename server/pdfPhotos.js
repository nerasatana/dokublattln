// Smaller copies of the photos for the PDF exports (all entries, and printing one entry).
// The scans are 300 dpi (≈ 2550 × 3500 px, up to ~4 MB). In the PDF a photo is at most one A4
// page, so 2000 px on the long side (≈ 170 dpi) plus JPEG quality 80 stays easy to read –
// handwriting and small print included – at roughly 1/7 of the size.
// The originals stay unchanged; the copies are cached in data/cache/pdf-photos and rebuilt
// when the original changes.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { config } from './config.js';

const MAX_SIDE = 2000;
const QUALITY = 80;
const CACHE_DIR = path.join(config.dataPath, 'cache', 'pdf-photos');

// Many photos one after the other: keep libvips' own cache small, the files are cached on disk.
sharp.cache(false);

const originalPath = (file) => path.join(config.dirs.photos, file);

/** "20261128-090000-k4fe-a1b2c3-2034-1795.jpg" → "20261128-090000-k4fe-a1b2c3"; null for other files */
function originalName(cacheName) {
  return cacheName.match(/^(.+)-\d+-\d+\.jpg$/)?.[1] ?? null;
}

/** Cache name contains size and modification time of the original → a replaced original gets a new copy. */
function cachePath(file, stat) {
  return path.join(CACHE_DIR, `${path.parse(file).name}-${stat.size}-${Math.round(stat.mtimeMs)}.jpg`);
}

const pending = new Map(); // cache path → promise (two requests for the same photo build it once)

/**
 * Path of the compressed copy (built on first use); null if the original is missing.
 * Throws if the image cannot be read.
 */
export async function pdfPhotoPath(file) {
  const stat = await fsp.stat(originalPath(file)).catch(() => null);
  if (!stat) return null;
  const target = cachePath(file, stat);
  if (fs.existsSync(target)) return target;

  if (!pending.has(target)) {
    const job = (async () => {
      await fsp.mkdir(CACHE_DIR, { recursive: true });
      const data = await sharp(originalPath(file))
        .rotate() // apply the EXIF orientation, the copy has none
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' }) // transparent PNG → white instead of black
        .jpeg({ quality: QUALITY, mozjpeg: true })
        .toBuffer();
      // Write next to it first, then rename: a half written file is never used
      const temp = `${target}.${process.pid}.tmp`;
      await fsp.writeFile(temp, data);
      await fsp.rename(temp, target);
      // Older copies of the same photo are no longer needed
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
  return pending.get(target);
}

/** The compressed copy as a buffer; falls back to the original if it cannot be converted. */
export async function pdfPhotoBuffer(file) {
  try {
    const p = await pdfPhotoPath(file);
    return p ? await fsp.readFile(p) : null;
  } catch (err) {
    console.error(`PDF photo ${file} could not be compressed, using the original:`, err.message);
    return fsp.readFile(originalPath(file)).catch(() => null);
  }
}

/** Size of the compressed copy if it exists already, otherwise an estimate from the original. */
export async function pdfPhotoSizeEstimate(file) {
  const stat = await fsp.stat(originalPath(file)).catch(() => null);
  if (!stat) return 0;
  const cached = await fsp.stat(cachePath(file, stat)).catch(() => null);
  return cached ? cached.size : Math.round(stat.size * 0.14); // measured: 278 MB → 38 MB
}

/**
 * Builds missing copies in the background, one photo at a time, so the first export is fast too.
 * Errors are only logged; the export builds anything still missing itself.
 */
export async function warmPdfPhotoCache() {
  const files = await fsp.readdir(config.dirs.photos).catch(() => []);
  let built = 0;
  for (const file of files) {
    const stat = await fsp.stat(originalPath(file)).catch(() => null);
    if (!stat?.isFile() || fs.existsSync(cachePath(file, stat))) continue;
    try {
      await pdfPhotoPath(file);
      built++;
    } catch (err) {
      console.error(`PDF photo ${file} could not be compressed:`, err.message);
    }
    await new Promise((resolve) => setTimeout(resolve, 20)); // leave room for requests
  }
  if (built) console.log(`PDF photos: ${built} smaller copies prepared.`);
}

/** Removes cached copies whose original photo no longer exists (e.g. after emptying the trash). */
export async function prunePdfPhotoCache() {
  const names = await fsp.readdir(CACHE_DIR).catch(() => []);
  const originals = new Set((await fsp.readdir(config.dirs.photos).catch(() => [])).map((f) => path.parse(f).name));
  for (const name of names) {
    if (name.endsWith('.tmp')) continue; // may be being written right now
    const base = originalName(name);
    if (!base || !originals.has(base)) await fsp.rm(path.join(CACHE_DIR, name), { force: true }).catch(() => {});
  }
}
