// Inbox for all uploads. The file name (e.g. 20261121-143005-k7p2.jpg) is the inboxId;
// its ID part later becomes the entry ID.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.ts';
import { UserError } from './errors.ts';

// Detect the image type from magic bytes – extension and MIME type from the browser are not trustworthy.
const IMAGE_TYPES: { ext: ImageExt; check: (b: Buffer) => boolean }[] = [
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

export type ImageExt = 'jpg' | 'png' | 'webp';

export const detectImageType = (buffer: Buffer | null | undefined): ImageExt | null => {
  if (!buffer || buffer.length < 12) return null;
  return IMAGE_TYPES.find((t) => t.check(buffer))?.ext ?? null;
};

export const ID_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}$/;
export const IMAGE_FILE_PATTERN = /^(\d{8}-\d{6}-[a-z0-9]{4})\.(jpg|png|webp)$/;
export const PHOTO_FILE_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}(-[a-z0-9]{6})?\.(jpg|png|webp)$/;
export const PDF_INBOX_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}\.pdf$/;
const INBOX_FILE_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}\.(jpg|png|webp|pdf|txt)$/;

export const randomChars = (n: number): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.randomBytes(n), (byte) => chars[byte % chars.length]).join('');
};

export const newId = (now = new Date()) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `${date}-${time}-${randomChars(4)}`;
};

export const saveToInbox = async (buffer: Buffer) => {
  const ext = detectImageType(buffer);
  if (!ext) {
    throw new UserError('Die Datei ist kein unterstütztes Bild. Erlaubt sind JPG, PNG und WebP.', 415);
  }
  const inboxId = `${newId()}.${ext}`;
  await fs.writeFile(path.join(config.dirs.inbox, inboxId), buffer);
  return { inboxId, ext };
};

export const saveInboxPdf = async (buffer: Buffer, text: string) => {
  const inboxId = `${newId()}.pdf`;
  const filePath = path.join(config.dirs.inbox, inboxId);
  await fs.writeFile(filePath, buffer);
  await fs.writeFile(textPath(filePath), text, 'utf8');
  return inboxId;
};

export const textPath = (pdfPath: string): string => {
  return pdfPath.replace(/\.pdf$/, '.txt');
};

/** inboxId comes from the client: the strict pattern rules out paths like "../..". */
export const inboxPath = (inboxId: unknown, kind: 'image' | 'pdf' = 'image'): string => {
  const pattern = kind === 'pdf' ? PDF_INBOX_PATTERN : IMAGE_FILE_PATTERN;
  if (typeof inboxId !== 'string' || !pattern.test(inboxId)) {
    throw new UserError(kind === 'pdf' ? 'Ungültige PDF-Referenz.' : 'Ungültige Bild-Referenz.');
  }
  return path.join(config.dirs.inbox, inboxId);
};

export const inboxIdParts = (inboxId: string): { id: string; ext: string } => {
  const [, id = '', ext = ''] = inboxId.match(IMAGE_FILE_PATTERN) ?? [];
  return { id, ext };
};

export const cleanInbox = async (maxAgeMs = config.inboxMaxAgeMs) => {
  const threshold = Date.now() - maxAgeMs;
  let deletedCount = 0;
  for (const name of await fs.readdir(config.dirs.inbox)) {
    if (!INBOX_FILE_PATTERN.test(name)) continue;
    const filePath = path.join(config.dirs.inbox, name);
    const info = await fs.stat(filePath);
    if (info.mtimeMs < threshold) {
      await fs.unlink(filePath);
      deletedCount++;
    }
  }
  return deletedCount;
};
