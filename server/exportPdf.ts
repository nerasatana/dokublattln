// Export of all entries as one PDF. The same layout runs as a dry run (only measuring, for the page
// count) and for real into a temp file while the client polls the progress.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { finished } from 'node:stream/promises';
import PDFDocument from 'pdfkit';
import * as fontkit from 'fontkit';
import i18next, { type TFunction } from 'i18next';
import { DEFAULT_LANGUAGE, LANGUAGES, i18nResources, supportedLanguage } from '#shared/i18n/index.ts';
import { config, projectRoot } from './config.ts';
import { readAllEntries } from './entries.ts';
import { randomChars } from './inbox.ts';
import { UserError } from './errors.ts';
import { renderMarkdown } from './markdownPdf.ts';
import { pdfPhotoBuffer, pdfPhotoSizeEstimate, prunePdfPhotoCache } from './pdfPhotos.ts';
import { categoryNames } from './categoryStore.ts';
import type { Entry, ExportInfo, ExportJob } from '#shared/types.ts';

interface PdfTexts {
  t: TFunction;
  date: (iso: string | number | Date) => string;
  locale: string;
}

// The texts travel with the document, so every layout function writes in the same language
type Doc = PDFKit.PDFDocument & { texts: PdfTexts };

const FONT_DIR = path.join(projectRoot, 'node_modules', '@expo-google-fonts', 'noto-sans');
const FONTS = {
  regular: path.join(FONT_DIR, '400Regular', 'NotoSans_400Regular.ttf'),
  bold: path.join(FONT_DIR, '700Bold', 'NotoSans_700Bold.ttf'),
  italic: path.join(FONT_DIR, '400Regular_Italic', 'NotoSans_400Regular_Italic.ttf'),
  boldItalic: path.join(FONT_DIR, '700Bold_Italic', 'NotoSans_700Bold_Italic.ttf'),
};

// Noto Sans has no arrows and math signs (≥ → ≈ …). They would print as empty boxes, so they are
// replaced by readable stand-ins. Anything else without a glyph stays (rare).
const REPLACEMENTS: Record<string, string> = {
  '≥': '>=',
  '≤': '<=',
  '≠': '!=',
  '≈': '~',
  '∞': 'unendlich',
  '√': 'Wurzel ',
  '∑': 'Summe ',
  '→': '->',
  '←': '<-',
  '↔': '<->',
  '⇒': '=>',
  '⇐': '<=',
  '⇔': '<=>',
  '↑': '^',
  '↓': 'v',
  '✓': '(ok)',
  '✔': '(ok)',
  '✗': '(x)',
  '✘': '(x)',
  '☐': '[ ]',
  '☑': '[x]',
  '☒': '[x]',
  '●': '•',
  '▪': '•',
  '■': '•',
  '◦': '•',
  '►': '>',
  '▶': '>',
};
const glyphFont = fontkit.openSync(FONTS.regular) as fontkit.Font;
const glyphCache = new Map<string, boolean>();
const hasGlyph = (char: string): boolean => {
  if (!glyphCache.has(char)) glyphCache.set(char, glyphFont.hasGlyphForCodePoint(char.codePointAt(0) ?? 0));
  return glyphCache.get(char) ?? false;
};
export const printable = (text: unknown): string => {
  // The range starts at U+0000 on purpose: everything up to Latin Extended-B passes unchanged
  // eslint-disable-next-line no-control-regex
  return String(text).replace(/[^\u0000-\u024F]/gu, (c) => (hasGlyph(c) ? c : (REPLACEMENTS[c] ?? c)));
};

// Light theme colors of the app ("Papier & Laub"); printed on white paper.
const COLOR = { text: '#1f2a1c', muted: '#585c4c', primary: '#3b6b29', border: '#e3ddcc', warning: '#86310b' };
const MARKDOWN_COLORS = {
  text: COLOR.text,
  muted: COLOR.muted,
  link: COLOR.primary,
  border: '#b9b29c',
  headerFill: '#eaf1df',
  headerText: '#2e5520',
  stripe: '#faf7ef',
};

const PAGE = { size: 'A4', margins: { top: 56, bottom: 70, left: 56, right: 56 } };
const PAGE_HEIGHT = 841.89;
const CONTENT_WIDTH = 595.28 - PAGE.margins.left - PAGE.margins.right;
const CONTENT_BOTTOM = PAGE_HEIGHT - PAGE.margins.bottom;
const FOOTER_Y = PAGE_HEIGHT - 44;

const EMBEDDABLE = /\.(jpe?g|png)$/i; // pdfkit cannot embed WebP
const JOB_ID = /^[a-z0-9]{10}$/;
const KEEP_FILE_MS = 30 * 60 * 1000;

const exportEntries = async (): Promise<Entry[]> => {
  const { entries } = await readAllEntries();
  const names = categoryNames();
  const order = (c: string) => (names.includes(c) ? names.indexOf(c) : names.length);
  return entries.sort(
    (a, b) => order(a.category) - order(b.category) || a.title.localeCompare(b.title, 'de', { sensitivity: 'base' }),
  );
};

const photoPath = (file: string) => path.join(config.dirs.photos, file);

const photoBytes = async (entries: Entry[]): Promise<number> => {
  let total = 0;
  for (const e of entries) {
    for (const file of e.photos ?? []) {
      total += await pdfPhotoSizeEstimate(file);
    }
  }
  return total;
};

const i18n = i18next.createInstance();
i18n.init({
  resources: i18nResources(),
  fallbackLng: DEFAULT_LANGUAGE,
  initAsync: false,
  interpolation: { escapeValue: false },
});

// Labels and date format of the PDF in one language; unknown codes get the default language
export const pdfTexts = (language: unknown): PdfTexts => {
  const lng = supportedLanguage(language) ?? DEFAULT_LANGUAGE;
  const locale = LANGUAGES[lng]?.locale ?? 'en-GB';
  const date = (iso: string | number | Date) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? '–'
      : d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  };
  return { t: i18n.getFixedT(lng), date, locale };
};

const newDocument = (texts: PdfTexts): Doc => {
  const { t, locale } = texts;
  const doc = new PDFDocument({
    size: PAGE.size,
    margins: PAGE.margins,
    autoFirstPage: false,
    bufferPages: true, // needed to write the TOC and the footers afterwards
    info: { Title: t('pdf.docTitle'), Creator: 'Dokublattln' },
    lang: locale,
    displayTitle: true,
  });
  // Every text written or measured goes through printable(), so measuring and drawing agree
  type Measure = (text: unknown, ...rest: unknown[]) => unknown;
  const methods = doc as unknown as Record<'text' | 'heightOfString' | 'widthOfString', Measure>;
  for (const method of ['text', 'heightOfString', 'widthOfString'] as const) {
    const original = methods[method].bind(doc);
    methods[method] = (text, ...rest) => original(typeof text === 'string' ? printable(text) : text, ...rest);
  }
  doc.registerFont('regular', FONTS.regular);
  doc.registerFont('bold', FONTS.bold);
  doc.registerFont('italic', FONTS.italic);
  doc.registerFont('boldItalic', FONTS.boldItalic);
  return Object.assign(doc, { texts }); // read by the layout functions below
};

// Two columns, so that the whole list usually fits on the first page.
const TOC_COLUMN_GAP = 26;
const TOC_COLUMN_WIDTH = (CONTENT_WIDTH - TOC_COLUMN_GAP) / 2;
const TOC_NUMBER_WIDTH = 22;
const TOC_FONT_SIZE = 9.5;

// draw=false only counts the TOC pages (so the entries can start after them), draw=true writes
// into them – same code, so the reserved page count always matches.
interface TocOptions {
  draw: boolean;
  startPages?: number[];
  totalPages?: number;
  exportedAt?: Date;
}

const layoutToc = (
  doc: Doc,
  entries: Entry[],
  { draw, startPages = [], totalPages = 0, exportedAt = new Date() }: TocOptions,
): number => {
  const { t, date } = doc.texts;
  const left = PAGE.margins.left;
  let page = 0;
  let column = 0;
  let y = PAGE.margins.top;
  if (draw) doc.switchToPage(0);

  if (draw) {
    doc
      .font('bold')
      .fontSize(9)
      .fillColor(COLOR.primary)
      .text('DOKUBLATTLN', left, y, { characterSpacing: 1, lineBreak: false });
    doc
      .font('bold')
      .fontSize(22)
      .fillColor(COLOR.text)
      .text(t('pdf.allEntries'), left, y + 16, { lineBreak: false });
    const meta = t('pdf.tocMeta', {
      date: date(exportedAt),
      entries: t('pdf.entries', { count: entries.length }),
      pages: t('pdf.pages', { count: totalPages }),
    });
    doc
      .font('regular')
      .fontSize(9.5)
      .fillColor(COLOR.muted)
      .text(meta, left, y + 50, { lineBreak: false });
    doc
      .moveTo(left, y + 72)
      .lineTo(left + CONTENT_WIDTH, y + 72)
      .lineWidth(0.75)
      .strokeColor(COLOR.border)
      .stroke();
  }
  let columnTop = y + 86;
  y = columnTop;

  const nextColumn = () => {
    if (column === 0) {
      column = 1;
    } else {
      column = 0;
      page += 1;
      columnTop = PAGE.margins.top;
      if (draw) doc.switchToPage(page);
    }
    y = columnTop;
  };

  const titleWidth = TOC_COLUMN_WIDTH - TOC_NUMBER_WIDTH - 8;
  let category: string | null = null;
  entries.forEach((entry, i) => {
    doc.font('regular').fontSize(TOC_FONT_SIZE);
    const rowHeight = doc.heightOfString(entry.title, { width: titleWidth, lineGap: 0.5 }) + 6;
    let newCategory = entry.category !== category;
    const gap = newCategory && y > columnTop ? 10 : 0;
    const headHeight = 17;
    // Keep a category heading together with its first entry
    if (y + gap + (newCategory ? headHeight : 0) + rowHeight > CONTENT_BOTTOM) {
      nextColumn();
      newCategory = true; // a category continuing in the next column gets its heading again
    }
    const x = left + column * (TOC_COLUMN_WIDTH + TOC_COLUMN_GAP);

    if (newCategory) {
      const continued = entry.category === category;
      category = entry.category;
      if (y > columnTop) y += 10;
      if (draw) {
        doc
          .font('bold')
          .fontSize(8.5)
          .fillColor(COLOR.primary)
          .text(`${entry.category.toUpperCase()}${continued ? ' (FORTSETZUNG)' : ''}`, x, y, {
            characterSpacing: 0.8,
            lineBreak: false,
          });
      }
      y += headHeight;
    }

    if (draw) {
      doc
        .font('regular')
        .fontSize(TOC_FONT_SIZE)
        .fillColor(COLOR.text)
        .text(entry.title, x, y, { width: titleWidth, lineGap: 0.5 });
      doc.fillColor(COLOR.muted).text(String((startPages[i] ?? 0) + 1), x + TOC_COLUMN_WIDTH - TOC_NUMBER_WIDTH, y, {
        width: TOC_NUMBER_WIDTH,
        align: 'right',
        lineBreak: false,
      });
      doc.goTo(x, y - 2, TOC_COLUMN_WIDTH, rowHeight, `entry-${i}`);
      const lineY = y + rowHeight - 3;
      doc
        .moveTo(x, lineY)
        .lineTo(x + TOC_COLUMN_WIDTH, lineY)
        .lineWidth(0.4)
        .strokeColor(COLOR.border)
        .stroke();
    }
    y += rowHeight;
  });
  return page + 1;
};

const ensureSpace = (doc: Doc, needed: number) => {
  if (doc.y + needed > CONTENT_BOTTOM) doc.addPage();
};

const sectionHeading = (doc: Doc, text: string) => {
  ensureSpace(doc, 60);
  doc.moveDown(0.9);
  doc
    .font('bold')
    .fontSize(11.5)
    .fillColor(COLOR.primary)
    .text(text, PAGE.margins.left, doc.y, { width: CONTENT_WIDTH });
  doc.moveDown(0.25);
};

const bodyText = (doc: Doc, text: string) => {
  doc
    .font('regular')
    .fontSize(10.5)
    .fillColor(COLOR.text)
    .text(text || '–', PAGE.margins.left, doc.y, { width: CONTENT_WIDTH, lineGap: 2.5 });
};

type OnPhoto = (file: string) => Promise<void>;

const renderEntry = async (
  doc: Doc,
  entry: Entry,
  { withImages, onPhoto }: { withImages: boolean; onPhoto?: OnPhoto },
) => {
  const x = PAGE.margins.left;
  doc
    .font('bold')
    .fontSize(9)
    .fillColor(COLOR.primary)
    .text(entry.category.toUpperCase(), x, PAGE.margins.top, { characterSpacing: 0.8 });
  doc.moveDown(0.3);
  doc.font('bold').fontSize(18).fillColor(COLOR.text).text(entry.title, { width: CONTENT_WIDTH, lineGap: 1 });
  doc.moveDown(0.3);
  const { t, date } = doc.texts;
  const dates =
    t('pdf.created', { date: date(entry.created) }) +
    (entry.updated && entry.updated !== entry.created ? ` · ${t('pdf.updated', { date: date(entry.updated) })}` : '');
  doc.font('regular').fontSize(9.5).fillColor(COLOR.muted).text(dates, { width: CONTENT_WIDTH });
  if (entry.tags?.length) doc.text(t('pdf.tags', { tags: entry.tags.join(', ') }), { width: CONTENT_WIDTH });

  if (entry.review) {
    doc.moveDown(0.5);
    doc
      .font('bold')
      .fontSize(10)
      .fillColor(COLOR.warning)
      .text(entry.review.note ? t('pdf.reviewNote', { note: entry.review.note }) : t('pdf.review'), {
        width: CONTENT_WIDTH,
      });
  }

  doc.moveDown(0.6);
  doc
    .moveTo(x, doc.y)
    .lineTo(x + CONTENT_WIDTH, doc.y)
    .lineWidth(0.75)
    .strokeColor(COLOR.border)
    .stroke();

  sectionHeading(doc, t('pdf.description'));
  bodyText(doc, entry.description);

  const photos = entry.photos ?? [];
  sectionHeading(
    doc,
    photos.length > 1 ? t('entryText.fromPhotos') : photos.length ? t('entryText.fromPhoto') : t('entryText.more'),
  );
  renderMarkdown(doc, entry.ocrText, {
    x,
    width: CONTENT_WIDTH,
    top: PAGE.margins.top,
    bottom: CONTENT_BOTTOM,
    colors: MARKDOWN_COLORS,
  });

  if (entry.links?.length) {
    sectionHeading(doc, t('links.label'));
    for (const link of entry.links) {
      ensureSpace(doc, 30);
      doc
        .font('regular')
        .fontSize(10.5)
        .fillColor(COLOR.text)
        .text(link.label || link.url, x, doc.y, { width: CONTENT_WIDTH, link: link.url });
      if (link.label) {
        doc
          .fontSize(9)
          .fillColor(COLOR.primary)
          .text(link.url, { width: CONTENT_WIDTH, link: link.url, underline: true });
      }
      doc.moveDown(0.35);
    }
  }

  if (entry.attachments?.length) {
    sectionHeading(doc, t('attachments.label'));
    doc.font('regular').fontSize(10.5).fillColor(COLOR.text);
    for (const a of entry.attachments) doc.text(`• ${a.name}`, x, doc.y, { width: CONTENT_WIDTH });
    doc.font('regular').fontSize(9).fillColor(COLOR.muted).text(t('pdf.attachmentsNote'), {
      width: CONTENT_WIDTH,
    });
  }

  if (photos.length) {
    sectionHeading(doc, t('pdf.photos', { count: photos.length }));
    for (const [i, file] of photos.entries()) {
      await renderPhoto(doc, file, { index: i, count: photos.length, withImages });
      await onPhoto?.(file);
    }
  }
};

const renderPhoto = async (
  doc: Doc,
  file: string,
  { index, count, withImages }: { index: number; count: number; withImages: boolean },
) => {
  const x = PAGE.margins.left;
  const { t } = doc.texts;
  const caption = count > 1 ? t('photos.position', { n: index + 1, count }) : '';
  const captionSpace = caption ? 18 : 6;
  let data: Buffer | null = null;
  // Layout only: the original is enough (same proportions); embedding: the compressed copy,
  // so the PDF stays small.
  if (EMBEDDABLE.test(file)) {
    data = withImages ? await pdfPhotoBuffer(file) : await fsp.readFile(photoPath(file)).catch(() => null);
  }

  if (!data) {
    ensureSpace(doc, 30);
    const reason = EMBEDDABLE.test(file) ? t('pdf.fileMissing') : t('pdf.formatUnsupported');
    doc
      .font('regular')
      .fontSize(9.5)
      .fillColor(COLOR.muted)
      .text(t('pdf.photoProblem', { caption: caption || t('pdf.photos', { count: 1 }), reason }), x, doc.y, {
        width: CONTENT_WIDTH,
      });
    doc.moveDown(0.5);
    return;
  }

  const image = doc.openImage(data);
  const rotated = image.orientation > 4; // EXIF: width and height swapped
  const width = rotated ? image.height : image.width;
  const height = rotated ? image.width : image.height;
  const maxHeight = CONTENT_BOTTOM - PAGE.margins.top - captionSpace;
  const scale = Math.min(CONTENT_WIDTH / width, maxHeight / height, 1.5);
  const w = width * scale;
  const h = height * scale;

  // Small leftover space at the end of a page is not worth a shrunken photo → new page
  if (doc.y + h + captionSpace > CONTENT_BOTTOM) doc.addPage();
  const y = doc.y;
  const left = x + (CONTENT_WIDTH - w) / 2;
  if (withImages) {
    doc.image(image, left, y, { fit: [w, h], align: 'center', valign: 'center' });
    doc.rect(left, y, w, h).lineWidth(0.5).strokeColor(COLOR.border).stroke();
  }
  doc.y = y + h + 4;
  if (caption) {
    doc
      .font('regular')
      .fontSize(9)
      .fillColor(COLOR.muted)
      .text(caption, x, doc.y, { width: CONTENT_WIDTH, align: 'center' });
  }
  doc.moveDown(0.8);
};

const drawFooters = (doc: Doc, exportedAt: Date) => {
  const { t, date } = doc.texts;
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // writing into the margin must not create a new page
    doc.font('regular').fontSize(8).fillColor(COLOR.muted);
    doc.text(t('pdf.footer', { date: date(exportedAt) }), PAGE.margins.left, FOOTER_Y, {
      width: CONTENT_WIDTH,
      lineBreak: false,
    });
    doc.text(t('pdf.pageOf', { n: i + 1, count }), PAGE.margins.left, FOOTER_Y, {
      width: CONTENT_WIDTH,
      align: 'right',
      lineBreak: false,
    });
    doc.page.margins.bottom = bottom;
  }
};

// Lays out the whole export and returns the page count. onEntry(i) / onPhoto(file) are awaited
// after each entry / photo (progress, cancel check).
interface LayoutOptions {
  withImages: boolean;
  exportedAt: Date;
  onEntry?: (i: number) => Promise<void>;
  onPhoto?: OnPhoto;
}

const layoutExport = async (
  doc: Doc,
  entries: Entry[],
  { withImages, exportedAt, onEntry, onPhoto }: LayoutOptions,
): Promise<{ totalPages: number; tocPages: number }> => {
  const tocPages = layoutToc(doc, entries, { draw: false });
  for (let i = 0; i < tocPages; i++) doc.addPage();
  doc.outline.addItem(doc.texts.t('pdf.contents'), { pageNumber: 0 });

  const startPages: number[] = [];
  let categoryOutline: PDFKit.PDFOutline | null = null;
  let category: string | null = null;
  for (const [i, entry] of entries.entries()) {
    doc.addPage();
    startPages.push(doc.bufferedPageRange().count - 1);
    doc.addNamedDestination(`entry-${i}`);
    if (entry.category !== category) {
      category = entry.category;
      categoryOutline = doc.outline.addItem(category);
    }
    categoryOutline?.addItem(entry.title);
    await renderEntry(doc, entry, { withImages, onPhoto });
    await onEntry?.(i);
  }

  const totalPages = doc.bufferedPageRange().count;
  layoutToc(doc, entries, { draw: true, startPages, totalPages, exportedAt });
  drawFooters(doc, exportedAt);
  return { totalPages, tocPages };
};

let infoCache: { key: string | null; value: ExportInfo | null } = { key: null, value: null };

export const exportInfo = async (language: unknown): Promise<ExportInfo> => {
  const entries = await exportEntries();
  const texts = pdfTexts(language);
  const key = JSON.stringify([texts.locale, entries.map((e) => [e.id, e.updated, e.photos])]);
  if (infoCache.key === key && infoCache.value) return infoCache.value;

  const doc = newDocument(texts);
  const { totalPages, tocPages } = await layoutExport(doc, entries, { withImages: false, exportedAt: new Date() });
  const photoCount = entries.reduce((n, e) => n + (e.photos?.length ?? 0), 0);
  const estimatedBytes = (await photoBytes(entries)) + 150_000 + entries.length * 4_000;
  const value = { entries: entries.length, pages: totalPages, tocPages, photos: photoCount, estimatedBytes };
  infoCache = { key, value };
  return value;
};

// Export job: one at a time, progress polled by the client.

interface Job {
  id: string;
  status: ExportJob['status'];
  phase: ExportJob['phase'];
  entriesDone: number;
  entriesTotal: number;
  unitsDone: number;
  unitsTotal: number;
  startedAt: number;
  finishedAt: number | null;
  pages: number | null;
  bytes: number | null;
  error: string | null;
  cancelled: boolean;
  texts: PdfTexts;
  file: string;
  writeError?: Error;
  cleanupTimer?: NodeJS.Timeout;
}

let job: Job | null = null;
const FILE_PREFIX = 'dokublattln-export-';

// Files from a previous server run (jobs only live in memory) are no longer reachable → delete
fsp
  .readdir(os.tmpdir())
  .then((names) =>
    Promise.all(
      names
        .filter((n) => n.startsWith(FILE_PREFIX) && n.endsWith('.pdf'))
        .map((n) => fsp.rm(path.join(os.tmpdir(), n), { force: true }).catch(() => {})),
    ),
  )
  .catch(() => {});

const publicJob = (j: Job): ExportJob => {
  return {
    id: j.id,
    status: j.status, // running | done | error | cancelled
    phase: j.phase, // prepare | entries | finish
    entriesDone: j.entriesDone,
    entriesTotal: j.entriesTotal,
    progress: Math.min(j.unitsDone / j.unitsTotal, 1),
    elapsedMs: (j.finishedAt ?? Date.now()) - j.startedAt,
    pages: j.pages,
    bytes: j.bytes,
    error: j.error,
  };
};

const removeFile = async (j: Job | null) => {
  clearTimeout(j?.cleanupTimer);
  if (j?.file) await fsp.rm(j.file, { force: true }).catch(() => {});
};

export const startExport = async (language: unknown): Promise<ExportJob> => {
  if (job?.status === 'running') return publicJob(job);
  await removeFile(job);

  const id = randomChars(10);
  job = {
    id,
    status: 'running',
    phase: 'prepare',
    entriesDone: 0,
    entriesTotal: 0,
    unitsDone: 0,
    unitsTotal: 1,
    startedAt: Date.now(),
    finishedAt: null,
    pages: null,
    bytes: null,
    error: null,
    cancelled: false,
    texts: pdfTexts(language),
    file: path.join(os.tmpdir(), `${FILE_PREFIX}${id}.pdf`),
  };
  void runExport(job);
  return publicJob(job);
};

const runExport = async (j: Job) => {
  let doc: Doc | null = null;
  let out: fs.WriteStream | null = null;
  try {
    const entries = await exportEntries();
    j.entriesTotal = entries.length;
    await prunePdfPhotoCache();

    // Progress units: photo bytes dominate the work; each entry counts at least a little.
    const sizes = new Map<string, number>();
    for (const e of entries) {
      for (const f of e.photos ?? [])
        sizes.set(
          f,
          await fsp.stat(photoPath(f)).then(
            (s) => s.size,
            () => 0,
          ),
        );
    }
    const ENTRY_UNITS = 200_000;
    const photoUnits = [...sizes.values()].reduce((a, b) => a + b, 0);
    const finishUnits = Math.max((photoUnits + entries.length * ENTRY_UNITS) * 0.05, ENTRY_UNITS);
    j.unitsTotal = photoUnits + entries.length * ENTRY_UNITS + finishUnits;
    j.phase = 'entries';

    doc = newDocument(j.texts);
    out = fs.createWriteStream(j.file);
    out.on('error', (err) => {
      j.writeError = err; // reported below; an unhandled stream error would stop the whole server
    });
    doc.pipe(out);
    const breath = () => new Promise<void>((resolve) => setImmediate(resolve)); // lets status requests through
    const checkCancel = () => {
      if (j.cancelled) throw new UserError('Export abgebrochen.');
    };

    const { totalPages } = await layoutExport(doc, entries, {
      withImages: true,
      exportedAt: new Date(j.startedAt),
      onPhoto: async (file) => {
        j.unitsDone += sizes.get(file) ?? 0;
        await breath();
        checkCancel();
      },
      onEntry: async (i) => {
        j.entriesDone = i + 1;
        j.unitsDone += ENTRY_UNITS;
        await breath();
        checkCancel();
      },
    });

    j.phase = 'finish';
    doc.end();
    await finished(out);
    if (j.writeError) throw j.writeError;
    j.unitsDone = j.unitsTotal;
    j.pages = totalPages;
    j.bytes = (await fsp.stat(j.file)).size;
    j.status = 'done';
    j.cleanupTimer = setTimeout(() => removeFile(j), KEEP_FILE_MS).unref();
  } catch (err) {
    // Close the file cleanly (destroying it while pdfkit still writes would throw), then delete it
    if (doc && out) {
      doc.unpipe(out);
      out.end();
      await finished(out).catch(() => {});
    }
    await removeFile(j);
    if (j.cancelled) {
      j.status = 'cancelled';
    } else {
      console.error('PDF export failed:', err);
      j.status = 'error';
      j.error = 'Der Export ist fehlgeschlagen. Details stehen im Server-Log.';
    }
  } finally {
    j.finishedAt = Date.now();
  }
};

const findJob = (id: string): Job => {
  if (!JOB_ID.test(String(id)) || !job || job.id !== id)
    throw new UserError('Diesen Export gibt es nicht (mehr).', 404);
  return job;
};

export const exportStatus = (id: string) => publicJob(findJob(id));

export const cancelExport = (id: string): ExportJob => {
  const j = findJob(id);
  if (j.status === 'running') j.cancelled = true;
  return publicJob(j);
};

export const exportFile = (id: string): { file: string; name: string } => {
  const j = findJob(id);
  if (j.status !== 'done') throw new UserError('Der Export ist noch nicht fertig.', 409);
  const date = new Date(j.startedAt);
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return { file: j.file, name: `${stamp}_dokublattln_${j.texts.t('pdf.fileName')}.pdf` };
};
