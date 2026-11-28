// Inbox for all uploads. The file name (e.g. 20261121-143005-k7p2.jpg) is the inboxId;
// its ID part later becomes the entry ID. PDFs are stored here with their extracted text (.txt).

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';
import { UserError } from './errors.js';

// Detect the image type from magic bytes – extension and MIME type from the browser are not trustworthy.
const IMAGE_TYPES = [
  { ext: 'jpg', check: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: 'png',
    check: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: 'webp',
    check: (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
];

export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  return IMAGE_TYPES.find((t) => t.check(buffer))?.ext ?? null;
}

// YYYYMMDD-HHMMSS-xxxx (local time + 4 random characters)
export const ID_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}$/;
// Images in the inbox and the first photo of older entries (same naming scheme).
export const IMAGE_FILE_PATTERN = /^(\d{8}-\d{6}-[a-z0-9]{4})\.(jpg|png|webp)$/;
// Stored photos: <entry-id>.<ext> or <entry-id>-<6 chars>.<ext>
export const PHOTO_FILE_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}(-[a-z0-9]{6})?\.(jpg|png|webp)$/;
const PDF_INBOX_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}\.pdf$/;
// Everything that may live in the inbox (for cleanup)
const INBOX_FILE_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}\.(jpg|png|webp|pdf|txt)$/;

export function randomChars(n) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.randomBytes(n), (byte) => chars[byte % chars.length]).join('');
}

export function newId(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `${date}-${time}-${randomChars(4)}`;
}

/** The file name is generated here – names from the user are never used. */
export async function saveToInbox(buffer) {
  const ext = detectImageType(buffer);
  if (!ext) {
    throw new UserError('Die Datei ist kein unterstütztes Bild. Erlaubt sind JPG, PNG und WebP.', 415);
  }
  const inboxId = `${newId()}.${ext}`;
  await fs.writeFile(path.join(config.dirs.inbox, inboxId), buffer);
  return { inboxId, ext };
}

export async function saveInboxPdf(buffer, text) {
  const inboxId = `${newId()}.pdf`;
  const filePath = path.join(config.dirs.inbox, inboxId);
  await fs.writeFile(filePath, buffer);
  await fs.writeFile(textPath(filePath), text, 'utf8');
  return inboxId;
}

export function textPath(pdfPath) {
  return pdfPath.replace(/\.pdf$/, '.txt');
}

/** inboxId comes from the client: the strict pattern rules out paths like "../..". */
export function inboxPath(inboxId, kind = 'image') {
  const pattern = kind === 'pdf' ? PDF_INBOX_PATTERN : IMAGE_FILE_PATTERN;
  if (typeof inboxId !== 'string' || !pattern.test(inboxId)) {
    throw new UserError(kind === 'pdf' ? 'Ungültige PDF-Referenz.' : 'Ungültige Bild-Referenz.');
  }
  return path.join(config.dirs.inbox, inboxId);
}

/** Expects an inboxId already checked by inboxPath(). */
export function inboxIdParts(inboxId) {
  const [, id, ext] = inboxId.match(IMAGE_FILE_PATTERN);
  return { id, ext };
}

export async function cleanInbox(maxAgeMs = config.inboxMaxAgeMs) {
  const threshold = Date.now() - maxAgeMs;
  let deletedCount = 0;
  for (const name of await fs.readdir(config.dirs.inbox)) {
    if (!INBOX_FILE_PATTERN.test(name)) continue; // leave foreign files alone
    const filePath = path.join(config.dirs.inbox, name);
    const info = await fs.stat(filePath);
    if (info.mtimeMs < threshold) {
      await fs.unlink(filePath);
      deletedCount++;
    }
  }
  return deletedCount;
}
