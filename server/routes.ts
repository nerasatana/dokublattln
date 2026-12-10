// API routes: validation and dispatch only; the logic lives in the other modules.

import path from 'node:path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  allTags,
  createTag,
  createTagGroup,
  deleteTag,
  deleteTagGroup,
  listTagGroups,
  renameTag,
  tagGroupImpact,
  updateTagGroup,
} from './tags.ts';
import { exportInfo, startExport, exportStatus, cancelExport, exportFile } from './exportPdf.ts';
import { pdfPhotoPath } from './pdfPhotos.ts';
import multer from 'multer';
import { config } from './config.ts';
import { UserError, errorMessage } from './errors.ts';
import { saveToInbox, saveInboxPdf, detectImageType, PHOTO_FILE_PATTERN } from './inbox.ts';
import { isPdf, readPdfText } from './pdf.ts';
import { recognizeText, suggestTitle } from './ocr.ts';
import {
  createEntry,
  readEntry,
  updateEntry,
  deleteEntry,
  flagForReview,
  setLinks,
  setTaskChecked,
  completeReview,
  clearReview,
  getTrashContents,
  getTrashEntry,
  trashFilePath,
  restoreFromTrash,
  purgeTrashEntry,
  purgeTrashFile,
  emptyTrash,
} from './entries.ts';
import { ATTACHMENT_PATTERN } from './entrySchemas.ts';
import { entryPage, search, similarEntries, getNeighbors, countNeedingReview } from './db.ts';
import { reindex } from './reindex.ts';
import { isCategory } from './categoryStore.ts';
import { listCategories, createCategory, updateCategory, deleteCategory } from './categories.ts';

export const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes, files: 2, fields: 0 },
});

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxPdfBytes, files: 1, fields: 0 },
});

// ocrImage = optional browser-prepared version used only for OCR. If recognition is too uncertain
// (handwriting), `text` stays empty and `rawText` holds the uncertain result.
router.post(
  '/analyze',
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'ocrImage', maxCount: 1 },
  ]),
  async (req, res) => {
    const files = req.files as Partial<Record<'photo' | 'ocrImage', Express.Multer.File[]>> | undefined;
    const photo = files?.photo?.[0];
    const ocrImage = files?.ocrImage?.[0];
    if (!photo) throw new UserError('Bitte ein Foto auswählen.');

    let ocrSource = photo.buffer;
    if (ocrImage) {
      if (!detectImageType(ocrImage.buffer)) throw new UserError('Das aufbereitete Bild ist ungültig.');
      ocrSource = ocrImage.buffer;
    }

    const { inboxId } = await saveToInbox(photo.buffer);

    if (req.query.ocr === 'no') {
      return res.json({
        inboxId,
        noOcr: true,
        readable: null,
        text: '',
        rawText: '',
        suggestedTitle: '',
        durationMs: 0,
      });
    }

    const start = Date.now();
    const { text, confidence } = await recognizeText(ocrSource);
    const readable = text.length > 0 && confidence >= config.ocrMinConfidence;

    res.json({
      inboxId,
      readable,
      confidence,
      text: readable ? text : '',
      rawText: readable ? '' : text,
      suggestedTitle: readable ? suggestTitle(text) : '',
      durationMs: Date.now() - start,
    });
  },
);

router.post('/attachments', pdfUpload.single('pdf'), async (req, res) => {
  const file = req.file;
  if (!file) throw new UserError('Bitte ein PDF auswählen.');
  if (!isPdf(file.buffer)) throw new UserError('Die Datei ist kein PDF.', 415);

  const { text, pages, note } = await readPdfText(file.buffer);
  const inboxId = await saveInboxPdf(file.buffer, text);
  res.status(201).json({
    inboxId,
    // multer delivers the file name as latin1 – convert to UTF-8 for umlauts
    name: Buffer.from(file.originalname, 'latin1').toString('utf8'),
    size: file.size,
    pages,
    textFound: text.length > 0,
    note,
  });
});

router.get('/attachments/:file', (req, res) => {
  const { file } = req.params;
  if (!ATTACHMENT_PATTERN.test(file)) return res.status(404).json({ error: 'PDF nicht gefunden.' });
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(config.dirs.attachments, file), { maxAge: '1d' }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'PDF nicht gefunden.' });
  });
});

router.get('/entries', (req, res) => {
  const page = Number.parseInt(String(req.query.page), 10) || 1;
  const pageSize = Math.min(Math.max(Number.parseInt(String(req.query.pageSize), 10) || 12, 1), 100);
  res.json(entryPage(page, pageSize, req.query.sort));
});

router.post('/entries', async (req, res) => {
  res.status(201).json(await createEntry(req.body));
});

router.put('/entries/:id/links', async (req, res) => {
  res.json(await setLinks(req.params.id, req.body?.links));
});

router.put('/entries/:id/tasks/:index', async (req, res) => {
  res.json(await setTaskChecked(req.params.id, Number(req.params.index), req.body?.checked));
});

router.put('/entries/:id/review', async (req, res) => {
  res.json(await flagForReview(req.params.id, req.body?.note));
});

router.post('/entries/:id/review/done', async (req, res) => {
  res.json(await completeReview(req.params.id));
});

router.delete('/entries/:id/review', async (req, res) => {
  res.json(await clearReview(req.params.id));
});

router.get('/review-count', (req, res) => {
  res.json({ count: countNeedingReview() });
});

router.get('/entries/:id/neighbors', (req, res) => {
  res.json(getNeighbors(req.params.id, req.query.sort));
});

router.get('/entries/:id', async (req, res) => {
  res.json(await readEntry(req.params.id));
});

router.put('/entries/:id', async (req, res) => {
  res.json(await updateEntry(req.params.id, req.body));
});

router.delete('/entries/:id', async (req, res) => {
  await deleteEntry(req.params.id);
  res.status(204).end();
});

// Only a guard against absurdly long hand-made URLs – the UI has no limit.
const MAX_FILTER_TAGS = 100;

router.get('/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 200) : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  if (category && !isCategory(category)) throw new UserError('Unbekannte Kategorie.');

  const raw: unknown[] = req.query.tag == null ? [] : ([] as unknown[]).concat(req.query.tag);
  const tags = raw
    .filter((t): t is string => typeof t === 'string' && t.trim() !== '')
    .map((t) => t.trim().slice(0, 50));
  if (tags.length > MAX_FILTER_TAGS)
    throw new UserError(`Zu viele Tags in der Anfrage (höchstens ${MAX_FILTER_TAGS}).`);

  const reviewOnly = req.query.review === '1';

  res.json(search({ q, category, tags, reviewOnly }));
});

router.post('/similar', (req, res) => {
  const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
  const { title, tags, text: content } = req.body ?? {};
  const tagList = (Array.isArray(tags) ? tags : String(tags ?? '').split(','))
    .filter((t: unknown): t is string => typeof t === 'string')
    .slice(0, 50);
  res.json(similarEntries({ title: text(title, 200), tags: tagList, text: text(content, 20_000) }));
});

router.get('/tags', (req, res) => {
  res.json(allTags());
});

router.post('/tags', async (req, res) => {
  res.status(201).json(await createTag(req.body));
});

router.get('/tag-groups', (req, res) => {
  res.json(listTagGroups());
});

router.post('/tag-groups', async (req, res) => {
  res.status(201).json(await createTagGroup(req.body));
});

router.put('/tag-groups/:name', async (req, res) => {
  res.json(await updateTagGroup(req.params.name, req.body));
});

// What deleting the group together with its tags would change
router.get('/tag-groups/:name/impact', (req, res) => {
  res.json(tagGroupImpact(req.params.name));
});

// deleteTags: also delete the group's tags, else they appear under "Weitere Tags"
router.delete('/tag-groups/:name', async (req, res) => {
  const { deleteTags, replaceWith } = req.body ?? {};
  res.json(await deleteTagGroup(req.params.name, { deleteTags: deleteTags === true, replaceWith }));
});

router.put('/tags/:tag', async (req, res) => {
  res.json(await renameTag(req.params.tag, req.body));
});

// replaceWith: tag for entries that would be left without any
router.delete('/tags/:tag', async (req, res) => {
  res.json(await deleteTag(req.params.tag, req.body?.replaceWith ?? req.query.replaceWith));
});

router.get('/trash', async (req, res) => {
  res.json(await getTrashContents());
});

router.get('/trash/file/:file', (req, res) => {
  const filePath = trashFilePath(req.params.file);
  if (!filePath) return res.status(404).json({ error: 'Datei nicht gefunden.' });
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Datei nicht gefunden.' });
  });
});

router.get('/trash/:id', async (req, res) => {
  res.json(await getTrashEntry(req.params.id));
});

router.post('/trash/:id/restore', async (req, res) => {
  res.json(await restoreFromTrash(req.params.id));
});

router.delete('/trash/file/:file', async (req, res) => {
  await purgeTrashFile(req.params.file);
  res.status(204).end();
});

router.delete('/trash/:id', async (req, res) => {
  res.json(await purgeTrashEntry(req.params.id));
});

router.delete('/trash', async (req, res) => {
  res.json(await emptyTrash());
});

router.get('/categories', (req, res) => {
  res.json(listCategories());
});

router.post('/categories', async (req, res) => {
  res.status(201).json(await createCategory(req.body));
});

router.put('/categories/:name', async (req, res) => {
  res.json(await updateCategory(req.params.name, req.body));
});

// moveTo: target for the entries that still use the category
router.delete('/categories/:name', async (req, res) => {
  res.json(await deleteCategory(req.params.name, req.body?.moveTo ?? req.query.moveTo));
});

router.post('/reindex', async (req, res) => {
  res.json(await reindex());
});

router.get('/photos/:file', (req, res) => {
  const { file } = req.params;
  if (!PHOTO_FILE_PATTERN.test(file)) return res.status(404).json({ error: 'Foto nicht gefunden.' });
  res.sendFile(path.join(config.dirs.photos, file), { maxAge: '1d' }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Foto nicht gefunden.' });
  });
});

router.get('/photos/:file/print', async (req, res) => {
  const { file } = req.params;
  if (!PHOTO_FILE_PATTERN.test(file)) return res.status(404).json({ error: 'Foto nicht gefunden.' });
  let target: string | null;
  try {
    target = await pdfPhotoPath(file);
  } catch (err) {
    console.error(`Print photo ${file} could not be compressed, sending the original:`, errorMessage(err));
    target = path.join(config.dirs.photos, file);
  }
  if (!target) return res.status(404).json({ error: 'Foto nicht gefunden.' });
  res.sendFile(target, { maxAge: '1d' }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Foto nicht gefunden.' });
  });
});

router.get('/export/info', async (req, res) => {
  res.json(await exportInfo(req.query.language));
});

router.post('/export', async (req, res) => {
  res.status(202).json(await startExport(req.query.language));
});

router.get('/export/:jobId', (req, res) => {
  res.json(exportStatus(req.params.jobId));
});

router.delete('/export/:jobId', (req, res) => {
  res.json(cancelExport(req.params.jobId));
});

router.get('/export/:jobId/file', (req, res) => {
  const { file, name } = exportFile(req.params.jobId);
  res.download(file, name, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Die Exportdatei ist nicht mehr vorhanden.' });
  });
});

router.use((req, res) => {
  res.status(404).json({ error: 'Diese Adresse gibt es nicht.' });
});

export const apiErrorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof UserError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err instanceof multer.MulterError) {
    const messages: Partial<Record<string, string>> = {
      LIMIT_FILE_SIZE: req.path.startsWith('/attachments')
        ? `Das PDF ist zu groß (maximal ${config.maxPdfBytes / 1024 / 1024} MB).`
        : `Das Bild ist zu groß (maximal ${config.maxUploadBytes / 1024 / 1024} MB).`,
      LIMIT_FILE_COUNT: 'Zu viele Dateien auf einmal.',
      LIMIT_UNEXPECTED_FILE: 'Unerwartetes Feld im Upload.',
    };
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({
      error: messages[err.code] ?? 'Der Upload ist fehlgeschlagen.',
    });
  }
  console.error(err);
  res.status(500).json({ error: 'Interner Fehler im Server. Details stehen im Server-Log.' });
};
