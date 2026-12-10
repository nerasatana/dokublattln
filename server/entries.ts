// Create, read, update and delete entries. Files are written first (source of truth),
// then the index – if that fails, `npm run reindex` fixes it.

import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.ts';
import { UserError, errorCode, errorMessage } from './errors.ts';
import { exists } from './files.ts';
import { ID_PATTERN, PHOTO_FILE_PATTERN, inboxPath, inboxIdParts, newId, randomChars, textPath } from './inbox.ts';
import { entryToMarkdown, markdownToEntry, tagsAsList } from './markdown.ts';
import { readPdfText } from './pdf.ts';
import { writeToIndex, removeFromIndex } from './db.ts';
import { categoryNames, defaultCategory, isCategory } from './categoryStore.ts';
import { MAX_LINKS, MAX_LINK_LABEL_LENGTH, MAX_URL_LENGTH, normalizeUrl } from '#shared/links.ts';
import { setTask } from '#shared/markdown.ts';
import { MAX_TAG_LENGTH } from '#shared/limits.ts';
import type { Attachment, Entry, Link } from '#shared/types.ts';

/** Attachment as requested by the form: `file` = keep, `inboxId` = newly uploaded. */
export type AttachmentRequest = { file: string; name: string } | { inboxId: string; name: string };
export type PhotoRequest = { file: string } | { inboxId: string };

export interface EntryInput {
  title: string;
  category: string;
  tags: string[];
  description: string;
  ocrText: string;
  attachments: AttachmentRequest[];
  photos: PhotoRequest[];
  links?: Link[];
}

export interface TrashEntrySummary {
  id: string;
  title: string;
  category: string;
  tags: string[];
  photoCount: number;
  attachmentCount: number;
  deletedAt: string | null;
}

export interface OrphanFile {
  file: string;
  kind: 'pdf' | 'photo';
  size: number;
  deletedAt: string;
}

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => Boolean(value) && typeof value === 'object';

const LIMITS = {
  title: 200,
  tag: MAX_TAG_LENGTH,
  tags: 30,
  description: 20_000,
  ocrText: 100_000,
  attachmentName: 150,
  reviewNote: 500,
};

// Stored PDF attachment: <entry-id>-<6 chars>.pdf
export const ATTACHMENT_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}-[a-z0-9]{6}\.pdf$/;

function textField(value: unknown, name: string, max: number): string {
  if (value == null) return '';
  if (typeof value !== 'string') throw new UserError(`Das Feld „${name}“ hat ein ungültiges Format.`);
  const text = value.replace(/\r\n/g, '\n').trim();
  if (text.length > max) throw new UserError(`Das Feld „${name}“ ist zu lang (maximal ${max} Zeichen).`);
  return text;
}

function cleanAttachmentName(name: unknown): string {
  const cleaned = String(name ?? '')
    .replace(/^.*[\\/]/, '')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .slice(0, LIMITS.attachmentName);
  return cleaned || 'Dokument.pdf';
}

// Expects the DESIRED list: { file, name } = keep, { inboxId, name } = newly uploaded.
// Anything in the old list but missing here gets removed.
function validateAttachments(raw: unknown): AttachmentRequest[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new UserError('Die Anhänge haben ein ungültiges Format.');
  if (raw.length > config.maxAttachments) {
    throw new UserError(`Höchstens ${config.maxAttachments} PDF-Anhänge pro Eintrag.`);
  }
  return raw.map((a: unknown): AttachmentRequest => {
    if (!isRaw(a)) throw new UserError('Die Anhänge haben ein ungültiges Format.');
    const name = cleanAttachmentName(a.name);
    if (a.file != null) {
      if (typeof a.file !== 'string' || !ATTACHMENT_PATTERN.test(a.file)) throw new UserError('Ungültiger Anhang.');
      return { file: a.file, name };
    }
    inboxPath(a.inboxId, 'pdf'); // throws on an invalid reference
    return { inboxId: a.inboxId as string, name };
  });
}

// Same idea as attachments: { file } = keep, { inboxId } = newly uploaded; order = display order.
function validatePhotos(raw: unknown): PhotoRequest[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new UserError('Die Fotos haben ein ungültiges Format.');
  if (raw.length > config.maxPhotos) throw new UserError(`Höchstens ${config.maxPhotos} Fotos pro Eintrag.`);
  return raw.map((f: unknown): PhotoRequest => {
    if (!isRaw(f)) throw new UserError('Die Fotos haben ein ungültiges Format.');
    if (f.file != null) {
      if (typeof f.file !== 'string' || !PHOTO_FILE_PATTERN.test(f.file)) throw new UserError('Ungültiges Foto.');
      return { file: f.file };
    }
    inboxPath(f.inboxId, 'image'); // throws on an invalid reference
    return { inboxId: f.inboxId as string };
  });
}

// "www.example.at" becomes "https://www.example.at"; only http(s) is allowed (no javascript:, file: …).
export function validateLinks(raw: unknown): Link[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new UserError('Die Links haben ein ungültiges Format.');
  if (raw.length > MAX_LINKS) throw new UserError(`Höchstens ${MAX_LINKS} Links pro Eintrag.`);
  return raw.map((l: unknown) => {
    if (!isRaw(l)) throw new UserError('Die Links haben ein ungültiges Format.');
    const input = textField(l.url, 'Adresse', MAX_URL_LENGTH).replace(/\s+/g, '');
    if (!input) throw new UserError('Bitte eine Adresse (URL) eingeben.');
    const url = normalizeUrl(input);
    if (!url)
      throw new UserError(`„${input.slice(0, 60)}“ ist keine gültige Webadresse (z. B. https://www.beispiel.at).`);
    const label = textField(l.label, 'Bezeichnung', MAX_LINK_LABEL_LENGTH).replace(/\s+/g, ' ');
    return { url, label };
  });
}

export function validateInput(raw: Raw = {}): EntryInput {
  const title = textField(raw.title, 'Titel', LIMITS.title).replace(/\s+/g, ' ');
  if (!title) throw new UserError('Bitte einen Titel eingeben.');

  if (!raw.category) throw new UserError('Bitte eine Kategorie wählen.');
  if (typeof raw.category !== 'string' || !isCategory(raw.category))
    throw new UserError('Bitte eine gültige Kategorie wählen.');

  if (raw.tags != null && typeof raw.tags !== 'string' && !Array.isArray(raw.tags)) {
    throw new UserError('Die Tags haben ein ungültiges Format.');
  }
  const tags = tagsAsList(raw.tags);
  if (tags.length === 0) throw new UserError('Bitte mindestens einen Tag eingeben.');
  if (tags.length > LIMITS.tags) throw new UserError(`Bitte höchstens ${LIMITS.tags} Tags angeben.`);
  const tooLong = tags.find((t) => t.length > LIMITS.tag);
  if (tooLong) throw new UserError(`Der Tag „${tooLong.slice(0, 20)}…“ ist zu lang (maximal ${LIMITS.tag} Zeichen).`);

  const description = textField(raw.description, 'Beschreibung', LIMITS.description);
  if (!description) throw new UserError('Bitte eine Beschreibung eingeben.');

  return {
    title,
    category: raw.category,
    tags,
    description,
    ocrText: textField(raw.ocrText, 'Text', LIMITS.ocrText),
    attachments: validateAttachments(raw.attachments),
    photos: validatePhotos(raw.photos),
    // Missing = keep the existing links (the edit form does not send them)
    ...(raw.links !== undefined ? { links: validateLinks(raw.links) } : {}),
  };
}

function mdPath(id: unknown): string {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new UserError('Ungültige Eintrags-ID.');
  return path.join(config.dirs.entries, `${id}.md`);
}

const attachmentPath = (file: string) => path.join(config.dirs.attachments, file);
const photoPath = (file: string) => path.join(config.dirs.photos, file);

/** Write to a temp file, then rename – so there is never a half-written .md file. */
async function writeFileSafely(filePath: string, content: string) {
  const tmp = `${filePath}.tmp`;
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, filePath);
}

// Changes with every change of the file, also one made by hand – used to detect conflicting edits.
const versionOf = (markdown: string) => createHash('sha256').update(markdown).digest('hex').slice(0, 16);

async function writeEntryFile(entry: Entry) {
  const markdown = entryToMarkdown(entry);
  await writeFileSafely(mdPath(entry.id), markdown);
  entry.version = versionOf(markdown);
}

async function moveToTrash(filePath: string) {
  try {
    await fs.rename(filePath, path.join(config.dirs.trash, path.basename(filePath)));
  } catch (err) {
    if (errorCode(err) !== 'ENOENT') throw err;
  }
}

// New PDFs move from inbox/ to attachments/; existing ones must belong to this entry.
// Removed ones go to the trash only AFTER the Markdown file has been saved.
async function applyAttachments(id: string, requested: AttachmentRequest[], existing: Attachment[] = []) {
  const existingFiles = new Set(existing.map((a) => a.file));
  const attachments: Attachment[] = [];

  for (const a of requested) {
    if ('file' in a) {
      if (!existingFiles.has(a.file)) throw new UserError('Ein Anhang gehört nicht zu diesem Eintrag.');
      attachments.push({ file: a.file, name: a.name });
      continue;
    }
    const source = inboxPath(a.inboxId, 'pdf');
    try {
      await fs.access(source);
    } catch {
      throw new UserError(`Das PDF „${a.name}“ ist nicht mehr vorhanden. Bitte erneut hinzufügen.`, 410);
    }
    const file = `${id}-${randomChars(6)}.pdf`;
    await fs.rename(source, attachmentPath(file));
    await fs.rename(textPath(source), textPath(attachmentPath(file))).catch(() => {}); // otherwise the text is regenerated
    attachments.push({ file, name: a.name });
  }

  const removed = existing.filter((old) => !attachments.some((a) => a.file === old.file));
  return { attachments, removed };
}

// New photos move from inbox/ to photos/. `firstName` = file name for the first new photo
// (a new entry keeps <id>.<ext>). Returns `undo` to move new photos back if saving fails.
async function applyPhotos(
  id: string,
  requested: PhotoRequest[],
  existing: string[] = [],
  firstName: string | null = null,
) {
  const photos: string[] = [];
  const moved: [string, string][] = [];
  const undo = async () => {
    for (const [from, to] of moved) await fs.rename(to, from).catch(() => {});
  };
  try {
    for (const f of requested) {
      if ('file' in f) {
        if (!existing.includes(f.file)) throw new UserError('Ein Foto gehört nicht zu diesem Eintrag.');
        if (!photos.includes(f.file)) photos.push(f.file);
        continue;
      }
      const source = inboxPath(f.inboxId, 'image');
      try {
        await fs.access(source);
      } catch {
        throw new UserError('Ein Foto ist nicht mehr vorhanden. Bitte lade es erneut hoch.', 410);
      }
      const { ext } = inboxIdParts(f.inboxId);
      const file = moved.length === 0 && firstName ? firstName : `${id}-${randomChars(6)}.${ext}`;
      await fs.rename(source, photoPath(file));
      moved.push([source, photoPath(file)]);
      photos.push(file);
    }
  } catch (err) {
    await undo();
    throw err;
  }
  const removed = existing.filter((old) => !photos.includes(old));
  return { photos, removed, undo };
}

async function movePhotosToTrash(photos: string[]) {
  for (const file of photos) {
    if (PHOTO_FILE_PATTERN.test(file)) await moveToTrash(photoPath(file));
  }
}

async function moveAttachmentsToTrash(attachments: Attachment[]) {
  for (const a of attachments) {
    if (!ATTACHMENT_PATTERN.test(a.file)) continue;
    await moveToTrash(attachmentPath(a.file));
    await moveToTrash(textPath(attachmentPath(a.file)));
  }
}

/** PDF text for the index from the .txt next to the PDF; regenerated if missing. */
export async function readAttachmentTexts(
  entry: Entry,
  warnings: string[] = [],
): Promise<(Attachment & { text: string })[]> {
  const result: (Attachment & { text: string })[] = [];
  for (const a of entry.attachments) {
    if (!ATTACHMENT_PATTERN.test(a.file)) {
      warnings.push(`${entry.id}: attachment "${a.file}" has an invalid file name – ignored`);
      continue;
    }
    const pdf = attachmentPath(a.file);
    let text: string;
    try {
      text = await fs.readFile(textPath(pdf), 'utf8');
    } catch {
      try {
        ({ text } = await readPdfText(await fs.readFile(pdf)));
        await fs.writeFile(textPath(pdf), text, 'utf8');
      } catch (err) {
        warnings.push(
          `${entry.id}: attachment "${a.name}" is missing or unreadable (${errorCode(err) ?? errorMessage(err)})`,
        );
        continue;
      }
    }
    result.push({ ...a, text });
  }
  return result;
}

export async function readEntry(id: unknown): Promise<Entry> {
  let content: string;
  try {
    content = await fs.readFile(mdPath(id), 'utf8');
  } catch (err) {
    if (errorCode(err) === 'ENOENT') throw new UserError('Diesen Eintrag gibt es nicht (mehr).', 404);
    throw err;
  }
  return { ...markdownToEntry(content), version: versionOf(content) };
}

/** The ID comes from the first newly uploaded photo (inbox name), otherwise a new one. */
export async function createEntry(raw: Raw = {}): Promise<Entry> {
  const { attachments: requested, photos: requestedPhotos, ...data } = validateInput(raw);
  const now = new Date().toISOString();

  if (requestedPhotos.some((f) => 'file' in f)) throw new UserError('Ein Foto gehört nicht zu diesem Eintrag.');
  const firstUpload = requestedPhotos[0];
  const parts = firstUpload && 'inboxId' in firstUpload ? inboxIdParts(firstUpload.inboxId) : null;
  const id = parts ? parts.id : newId();

  const { photos, undo } = await applyPhotos(id, requestedPhotos, [], parts && `${parts.id}.${parts.ext}`);
  try {
    const { attachments } = await applyAttachments(id, requested);
    const entry: Entry = {
      id,
      links: [],
      review: null,
      lastReviewed: null,
      ...data,
      created: now,
      updated: now,
      photos,
      attachments,
    };
    await writeEntryFile(entry);
    writeToIndex(entry, await readAttachmentTexts(entry));
    return entry;
  } catch (err) {
    await undo();
    throw err;
  }
}

/** raw.version (optional): the version the form was loaded with; if the file changed since, nothing is saved. */
export async function updateEntry(id: unknown, raw: Raw = {}): Promise<Entry> {
  const prev = await readEntry(id);
  if (raw.version !== undefined && raw.version !== prev.version) {
    throw new UserError(
      'Der Eintrag wurde inzwischen an anderer Stelle geändert (z. B. in einem anderen Tab). Deine Änderungen wurden nicht gespeichert.',
      409,
    );
  }
  const { attachments: requested, photos: requestedPhotos, ...data } = validateInput(raw);
  const { photos, removed: removedPhotos, undo } = await applyPhotos(prev.id, requestedPhotos, prev.photos);
  let attachments: Attachment[], removed: Attachment[];
  try {
    ({ attachments, removed } = await applyAttachments(prev.id, requested, prev.attachments));
  } catch (err) {
    await undo();
    throw err;
  }

  const entry: Entry = { ...prev, ...data, photos, attachments, id: prev.id, updated: new Date().toISOString() };
  await writeEntryFile(entry);
  await moveAttachmentsToTrash(removed);
  await movePhotosToTrash(removedPhotos);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

export async function setTaskChecked(id: unknown, index: unknown, checked: unknown): Promise<Entry> {
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) throw new UserError('Ungültige Checkbox.');
  if (typeof checked !== 'boolean') throw new UserError('„checked“ muss true oder false sein.');
  const prev = await readEntry(id);
  const ocrText = setTask(prev.ocrText, index, checked);
  if (ocrText === null) throw new UserError('Diese Checkbox gibt es nicht mehr. Bitte lade die Seite neu.', 409);
  const entry = { ...prev, ocrText, updated: new Date().toISOString() };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

export async function setLinks(id: unknown, rawLinks: unknown): Promise<Entry> {
  const links = validateLinks(rawLinks);
  const prev = await readEntry(id);
  const entry = { ...prev, links, updated: new Date().toISOString() };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

// Only changes the flag; "updated" stays because the content did not change.

export async function flagForReview(id: unknown, rawNote: unknown): Promise<Entry> {
  const note = textField(rawNote, 'Hinweis', LIMITS.reviewNote);
  const prev = await readEntry(id);
  const entry = { ...prev, review: { flaggedAt: prev.review?.flaggedAt || new Date().toISOString(), note } };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

export async function completeReview(id: unknown): Promise<Entry> {
  const prev = await readEntry(id);
  if (!prev.review) throw new UserError('Dieser Eintrag ist nicht zur Kontrolle markiert.', 409);
  const entry = { ...prev, review: null, lastReviewed: new Date().toISOString() };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

export async function clearReview(id: unknown): Promise<Entry> {
  const prev = await readEntry(id);
  if (!prev.review) throw new UserError('Dieser Eintrag ist nicht zur Kontrolle markiert.', 409);
  const entry = { ...prev, review: null };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

export async function deleteEntry(id: string): Promise<void> {
  const entry = await readEntry(id);
  await moveToTrash(mdPath(id));
  // modification time = deletion time (shown in the trash view)
  const now = new Date();
  await fs.utimes(trashPath(`${id}.md`), now, now).catch(() => {});
  await movePhotosToTrash(entry.photos);
  await moveAttachmentsToTrash(entry.attachments);
  removeFromIndex(id);
}

const trashPath = (file: string) => path.join(config.dirs.trash, file);

// Only files created by this app are touched in the trash.
const TRASH_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}(-[a-z0-9]{6})?\.(md|jpg|png|webp|pdf|txt)$/;

async function trashFiles() {
  return (await fs.readdir(config.dirs.trash)).filter((n) => TRASH_PATTERN.test(n));
}

async function readTrashEntry(id: unknown): Promise<Entry> {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new UserError('Ungültige Eintrags-ID.');
  try {
    return markdownToEntry(await fs.readFile(trashPath(`${id}.md`), 'utf8'));
  } catch (err) {
    if (errorCode(err) === 'ENOENT') throw new UserError('Dieser Eintrag liegt nicht (mehr) im Papierkorb.', 404);
    throw err;
  }
}

/** orphanFiles: photos and PDFs removed while editing entries that still exist */
export async function getTrashContents() {
  const fileList = await trashFiles();
  const entries: TrashEntrySummary[] = [];
  for (const name of fileList.filter((n) => n.endsWith('.md'))) {
    try {
      const e = markdownToEntry(await fs.readFile(trashPath(name), 'utf8'));
      const info = await fs.stat(trashPath(name));
      entries.push({
        id: name.slice(0, -3),
        title: e.title || '(ohne Titel)',
        category: e.category,
        tags: e.tags,
        photoCount: e.photos.length,
        attachmentCount: e.attachments.length,
        deletedAt: info.mtime.toISOString(),
      });
    } catch {
      entries.push({
        id: name.slice(0, -3),
        title: `(unlesbar: ${name})`,
        category: '',
        tags: [],
        photoCount: 0,
        attachmentCount: 0,
        deletedAt: null,
      });
    }
  }
  entries.sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''));

  const idsInTrash = new Set(entries.map((e) => e.id));
  const orphanFiles: OrphanFile[] = [];
  for (const name of fileList) {
    const kind = ATTACHMENT_PATTERN.test(name) ? 'pdf' : PHOTO_FILE_PATTERN.test(name) ? 'photo' : null;
    if (!kind || idsInTrash.has(name.slice(0, 20))) continue;
    const info = await fs.stat(trashPath(name));
    orphanFiles.push({ file: name, kind, size: info.size, deletedAt: info.mtime.toISOString() });
  }
  orphanFiles.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  return { entries, orphanFiles };
}

export async function getTrashEntry(id: unknown): Promise<Entry> {
  return readTrashEntry(id);
}

export function trashFilePath(file: unknown): string | null {
  if (typeof file !== 'string' || !(PHOTO_FILE_PATTERN.test(file) || ATTACHMENT_PATTERN.test(file))) return null;
  return trashPath(file);
}

export async function restoreFromTrash(id: string): Promise<Entry> {
  const entry = await readTrashEntry(id);
  if (await exists(mdPath(id))) {
    throw new UserError('Ein Eintrag mit derselben ID ist bereits vorhanden – Wiederherstellen nicht möglich.', 409);
  }

  // Move the Markdown file back last – it is the source of truth
  const restoreFile = async (file: string, target: string) => {
    if (await exists(trashPath(file))) await fs.rename(trashPath(file), path.join(target, file));
  };
  for (const file of entry.photos) {
    if (PHOTO_FILE_PATTERN.test(file)) await restoreFile(file, config.dirs.photos);
  }
  for (const a of entry.attachments) {
    if (!ATTACHMENT_PATTERN.test(a.file)) continue;
    await restoreFile(a.file, config.dirs.attachments);
    await restoreFile(a.file.replace(/\.pdf$/, '.txt'), config.dirs.attachments);
  }
  await fs.rename(trashPath(`${id}.md`), mdPath(id));
  // Its category may have been deleted in the meantime
  if (!isCategory(entry.category)) {
    entry.category = defaultCategory();
    await writeEntryFile(entry);
  }

  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
}

/** PERMANENT – including the entry's photos, PDFs and previously removed files. */
export async function purgeTrashEntry(id: unknown) {
  await readTrashEntry(id); // checks the ID and that it really is in the trash
  let count = 0;
  for (const name of await trashFiles()) {
    if (name.startsWith(`${id}.`) || name.startsWith(`${id}-`)) {
      await fs.unlink(trashPath(name));
      count++;
    }
  }
  return { deletedFiles: count };
}

export async function purgeTrashFile(file: unknown) {
  if (typeof file !== 'string' || !trashFilePath(file)) throw new UserError('Ungültiger Dateiname.');
  if (!(await exists(trashPath(file)))) throw new UserError('Diese Datei liegt nicht im Papierkorb.', 404);
  await fs.unlink(trashPath(file));
  await fs.unlink(trashPath(file.replace(/\.pdf$/, '.txt'))).catch(() => {});
}

export async function emptyTrash() {
  const fileList = await trashFiles();
  for (const name of fileList) await fs.unlink(trashPath(name));
  return { deletedFiles: fileList.length };
}

/** change(entry) returns the changed entry or null; applies to the trash too, "updated" stays. */
export async function rewriteEntries(change: (entry: Entry) => Entry | null) {
  for (const name of await fs.readdir(config.dirs.entries)) {
    const id = name.slice(0, -3);
    if (!name.endsWith('.md') || !ID_PATTERN.test(id)) continue;
    const entry = await readEntry(id).catch(() => null);
    const changed = entry && change(entry);
    if (!changed) continue;
    await writeEntryFile(changed);
    writeToIndex(changed, await readAttachmentTexts(changed));
  }
  for (const name of await trashFiles()) {
    if (!name.endsWith('.md')) continue;
    try {
      const changed = change(markdownToEntry(await fs.readFile(trashPath(name), 'utf8')));
      if (!changed) continue;
      const { atime, mtime } = await fs.stat(trashPath(name));
      await writeFileSafely(trashPath(name), entryToMarkdown(changed));
      await fs.utimes(trashPath(name), atime, mtime); // mtime = deletion time
    } catch {
      // unreadable files in the trash stay as they are
    }
  }
}

export const moveCategory = (from: string, to: string) =>
  rewriteEntries((entry) => (entry.category === from ? { ...entry, category: to } : null));

export async function readAllEntries() {
  const entries: Entry[] = [];
  const warnings: string[] = [];
  const categories = categoryNames();
  const fallback = defaultCategory();

  for (const name of await fs.readdir(config.dirs.entries)) {
    if (!name.endsWith('.md')) continue;
    const id = name.slice(0, -3);
    try {
      if (!ID_PATTERN.test(id)) throw new Error('file name does not match YYYYMMDD-HHMMSS-xxxx.md');
      const e = markdownToEntry(await fs.readFile(path.join(config.dirs.entries, name), 'utf8'));
      if (e.id !== id) throw new Error(`id in the front matter ("${e.id}") does not match the file name`);
      if (!e.title) throw new Error('title is missing');
      if (!categories.includes(e.category)) {
        warnings.push(`${name}: unknown category "${e.category}" – filed under "${fallback}"`);
        e.category = fallback;
      }
      if (!e.created) e.created = e.updated = new Date(0).toISOString();
      entries.push(e);
    } catch (err) {
      warnings.push(`${name}: skipped (${errorMessage(err)})`);
    }
  }
  return { entries, warnings };
}
