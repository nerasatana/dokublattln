// Create, read, update and delete entries. Files are written first (source of truth),
// then the index – if that fails, `npm run reindex` fixes it.

import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.ts';
import { UserError, errorCode, errorMessage } from './errors.ts';
import { exists } from './files.ts';
import { ID_PATTERN, PHOTO_FILE_PATTERN, inboxPath, inboxIdParts, newId, randomChars, textPath } from './inbox.ts';
import { entryToMarkdown, markdownToEntry } from './markdown.ts';
import {
  ATTACHMENT_PATTERN,
  LIMITS,
  entrySchema,
  linksSchema,
  parseOrThrow,
  taskSchema,
  text,
  type EntryInput,
} from './entrySchemas.ts';
import { readPdfText } from './pdf.ts';
import { writeToIndex, removeFromIndex } from './db.ts';
import { categoryNames, defaultCategory, isCategory } from './categoryStore.ts';
import { setTask } from '#shared/markdown.ts';
import type {
  Attachment,
  AttachmentRequest,
  Entry,
  Link,
  OrphanFile,
  PhotoRequest,
  TrashContents,
  TrashEntrySummary,
} from '#shared/types.ts';

type Raw = Record<string, unknown>;

export const validateLinks = (raw: unknown): Link[] => {
  return parseOrThrow(linksSchema, raw);
};

export const validateInput = (raw: unknown = {}): EntryInput => {
  // Anything but an object counts as an empty form
  const body = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return parseOrThrow(entrySchema, body);
};

const mdPath = (id: unknown): string => {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new UserError('Ungültige Eintrags-ID.');
  return path.join(config.dirs.entries, `${id}.md`);
};

const attachmentPath = (file: string) => path.join(config.dirs.attachments, file);
const photoPath = (file: string) => path.join(config.dirs.photos, file);

/** Write to a temp file, then rename – so there is never a half-written .md file. */
const writeFileSafely = async (filePath: string, content: string) => {
  const tmp = `${filePath}.tmp`;
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, filePath);
};

// Changes with every change of the file, also one made by hand – used to detect conflicting edits.
const versionOf = (markdown: string) => createHash('sha256').update(markdown).digest('hex').slice(0, 16);

const writeEntryFile = async (entry: Entry) => {
  const markdown = entryToMarkdown(entry);
  await writeFileSafely(mdPath(entry.id), markdown);
  entry.version = versionOf(markdown);
};

const moveToTrash = async (filePath: string) => {
  try {
    await fs.rename(filePath, path.join(config.dirs.trash, path.basename(filePath)));
  } catch (err) {
    if (errorCode(err) !== 'ENOENT') throw err;
  }
};

// New PDFs move from inbox/ to attachments/; existing ones must belong to this entry.
// Removed ones go to the trash only AFTER the Markdown file has been saved.
const applyAttachments = async (id: string, requested: AttachmentRequest[], existing: Attachment[] = []) => {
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
};

// New photos move from inbox/ to photos/. `firstName` = file name for the first new photo
// (a new entry keeps <id>.<ext>). Returns `undo` to move new photos back if saving fails.
const applyPhotos = async (
  id: string,
  requested: PhotoRequest[],
  existing: string[] = [],
  firstName: string | null = null,
) => {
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
};

const movePhotosToTrash = async (photos: string[]) => {
  for (const file of photos) {
    if (PHOTO_FILE_PATTERN.test(file)) await moveToTrash(photoPath(file));
  }
};

const moveAttachmentsToTrash = async (attachments: Attachment[]) => {
  for (const a of attachments) {
    if (!ATTACHMENT_PATTERN.test(a.file)) continue;
    await moveToTrash(attachmentPath(a.file));
    await moveToTrash(textPath(attachmentPath(a.file)));
  }
};

/** PDF text for the index from the .txt next to the PDF; regenerated if missing. */
export const readAttachmentTexts = async (
  entry: Entry,
  warnings: string[] = [],
): Promise<(Attachment & { text: string })[]> => {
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
};

export const readEntry = async (id: unknown): Promise<Entry> => {
  let content: string;
  try {
    content = await fs.readFile(mdPath(id), 'utf8');
  } catch (err) {
    if (errorCode(err) === 'ENOENT') throw new UserError('Diesen Eintrag gibt es nicht (mehr).', 404);
    throw err;
  }
  return { ...markdownToEntry(content), version: versionOf(content) };
};

/** The ID comes from the first newly uploaded photo (inbox name), otherwise a new one. */
export const createEntry = async (raw: unknown = {}): Promise<Entry> => {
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
};

/** raw.version (optional): the version the form was loaded with; if the file changed since, nothing is saved. */
export const updateEntry = async (id: unknown, raw: Raw = {}): Promise<Entry> => {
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
};

export const setTaskChecked = async (id: unknown, index: unknown, checked: unknown): Promise<Entry> => {
  const task = parseOrThrow(taskSchema, { index, checked });
  const prev = await readEntry(id);
  const ocrText = setTask(prev.ocrText, task.index, task.checked);
  if (ocrText === null) throw new UserError('Diese Checkbox gibt es nicht mehr. Bitte lade die Seite neu.', 409);
  const entry = { ...prev, ocrText, updated: new Date().toISOString() };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
};

export const setLinks = async (id: unknown, rawLinks: unknown): Promise<Entry> => {
  const links = validateLinks(rawLinks);
  const prev = await readEntry(id);
  const entry = { ...prev, links, updated: new Date().toISOString() };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
};

// Only changes the flag; "updated" stays because the content did not change.

export const flagForReview = async (id: unknown, rawNote: unknown): Promise<Entry> => {
  const note = parseOrThrow(text('Hinweis', LIMITS.reviewNote), rawNote);
  const prev = await readEntry(id);
  const entry = { ...prev, review: { flaggedAt: prev.review?.flaggedAt || new Date().toISOString(), note } };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
};

export const completeReview = async (id: unknown): Promise<Entry> => {
  const prev = await readEntry(id);
  if (!prev.review) throw new UserError('Dieser Eintrag ist nicht zur Kontrolle markiert.', 409);
  const entry = { ...prev, review: null, lastReviewed: new Date().toISOString() };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
};

export const clearReview = async (id: unknown): Promise<Entry> => {
  const prev = await readEntry(id);
  if (!prev.review) throw new UserError('Dieser Eintrag ist nicht zur Kontrolle markiert.', 409);
  const entry = { ...prev, review: null };
  await writeEntryFile(entry);
  writeToIndex(entry, await readAttachmentTexts(entry));
  return entry;
};

export const deleteEntry = async (id: string): Promise<void> => {
  const entry = await readEntry(id);
  await moveToTrash(mdPath(id));
  // modification time = deletion time (shown in the trash view)
  const now = new Date();
  await fs.utimes(trashPath(`${id}.md`), now, now).catch(() => {});
  await movePhotosToTrash(entry.photos);
  await moveAttachmentsToTrash(entry.attachments);
  removeFromIndex(id);
};

const trashPath = (file: string) => path.join(config.dirs.trash, file);

// Only files created by this app are touched in the trash.
const TRASH_PATTERN = /^\d{8}-\d{6}-[a-z0-9]{4}(-[a-z0-9]{6})?\.(md|jpg|png|webp|pdf|txt)$/;

const trashFiles = async () => {
  return (await fs.readdir(config.dirs.trash)).filter((n) => TRASH_PATTERN.test(n));
};

const readTrashEntry = async (id: unknown): Promise<Entry> => {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new UserError('Ungültige Eintrags-ID.');
  try {
    return markdownToEntry(await fs.readFile(trashPath(`${id}.md`), 'utf8'));
  } catch (err) {
    if (errorCode(err) === 'ENOENT') throw new UserError('Dieser Eintrag liegt nicht (mehr) im Papierkorb.', 404);
    throw err;
  }
};

/** orphanFiles: photos and PDFs removed while editing entries that still exist */
export const getTrashContents = async (): Promise<TrashContents> => {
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
};

export const getTrashEntry = async (id: unknown): Promise<Entry> => {
  return readTrashEntry(id);
};

export const trashFilePath = (file: unknown): string | null => {
  if (typeof file !== 'string' || !(PHOTO_FILE_PATTERN.test(file) || ATTACHMENT_PATTERN.test(file))) return null;
  return trashPath(file);
};

export const restoreFromTrash = async (id: string): Promise<Entry> => {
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
};

/** PERMANENT – including the entry's photos, PDFs and previously removed files. */
export const purgeTrashEntry = async (id: unknown) => {
  await readTrashEntry(id); // checks the ID and that it really is in the trash
  let count = 0;
  for (const name of await trashFiles()) {
    if (name.startsWith(`${id}.`) || name.startsWith(`${id}-`)) {
      await fs.unlink(trashPath(name));
      count++;
    }
  }
  return { deletedFiles: count };
};

export const purgeTrashFile = async (file: unknown) => {
  if (typeof file !== 'string' || !trashFilePath(file)) throw new UserError('Ungültiger Dateiname.');
  if (!(await exists(trashPath(file)))) throw new UserError('Diese Datei liegt nicht im Papierkorb.', 404);
  await fs.unlink(trashPath(file));
  await fs.unlink(trashPath(file.replace(/\.pdf$/, '.txt'))).catch(() => {});
};

export const emptyTrash = async () => {
  const fileList = await trashFiles();
  for (const name of fileList) await fs.unlink(trashPath(name));
  return { deletedFiles: fileList.length };
};

/** change(entry) returns the changed entry or null; applies to the trash too, "updated" stays. */
export const rewriteEntries = async (change: (entry: Entry) => Entry | null) => {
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
};

export const moveCategory = (from: string, to: string) =>
  rewriteEntries((entry) => (entry.category === from ? { ...entry, category: to } : null));

export const readAllEntries = async () => {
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
};
