// Export of all entries as one PDF: table of contents first, then every entry on its own page(s).
// The same layout code runs twice: as a dry run (no image data, only measuring) for the page count
// on the export page, and for real into a temporary file while the client polls the progress.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { finished } from 'node:stream/promises';
import PDFDocument from 'pdfkit';
import * as fontkit from 'fontkit';
import { config, projectRoot } from './config.js';
import { readAllEntries } from './entries.js';
import { randomChars } from './inbox.js';
import { UserError } from './errors.js';
import { renderMarkdown } from './markdownPdf.js';
import { pdfPhotoBuffer, pdfPhotoSizeEstimate, prunePdfPhotoCache } from './pdfPhotos.js';
import { CATEGORIES } from '../shared/categories.js';

// Noto Sans covers German text incl. „“ – … € µ ½; arrows and math signs are replaced (see printable()).
const FONT_DIR = path.join(projectRoot, 'node_modules', '@expo-google-fonts', 'noto-sans');
const FONTS = {
  regular: path.join(FONT_DIR, '400Regular', 'NotoSans_400Regular.ttf'),
  bold: path.join(FONT_DIR, '700Bold', 'NotoSans_700Bold.ttf'),
  italic: path.join(FONT_DIR, '400Regular_Italic', 'NotoSans_400Regular_Italic.ttf'),
  boldItalic: path.join(FONT_DIR, '700Bold_Italic', 'NotoSans_700Bold_Italic.ttf'),
};

// Noto Sans has no arrows and math signs (≥ → ≈ …). They would print as empty boxes, so they are
// replaced by readable stand-ins. Anything else without a glyph stays (rare).
const REPLACEMENTS = {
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
const glyphFont = fontkit.openSync(FONTS.regular);
const glyphCache = new Map();
const hasGlyph = (char) => {
  if (!glyphCache.has(char)) glyphCache.set(char, glyphFont.hasGlyphForCodePoint(char.codePointAt(0)));
  return glyphCache.get(char);
};
/** Text as it can be printed with Noto Sans. */
export function printable(text) {
  // The range starts at U+0000 on purpose: everything up to Latin Extended-B passes unchanged
  // eslint-disable-next-line no-control-regex
  return String(text).replace(/[^\u0000-\u024F]/gu, (c) => (hasGlyph(c) ? c : (REPLACEMENTS[c] ?? c)));
}

// Light theme colors of the app ("Papier & Laub"); printed on white paper.
const COLOR = { text: '#1f2a1c', muted: '#585c4c', primary: '#3b6b29', border: '#e3ddcc', warning: '#86310b' };
// Tables and links in the Markdown text field
const MARKDOWN_COLORS = {
  text: COLOR.text,
  muted: COLOR.muted,
  link: COLOR.primary,
  border: '#b9b29c',
  headerFill: '#eaf1df',
  headerText: '#2e5520',
  stripe: '#faf7ef',
};

// A4 in points; bottom margin leaves room for the footer.
const PAGE = { size: 'A4', margins: { top: 56, bottom: 70, left: 56, right: 56 } };
const PAGE_HEIGHT = 841.89;
const CONTENT_WIDTH = 595.28 - PAGE.margins.left - PAGE.margins.right;
const CONTENT_BOTTOM = PAGE_HEIGHT - PAGE.margins.bottom;
const FOOTER_Y = PAGE_HEIGHT - 44;

const EMBEDDABLE = /\.(jpe?g|png)$/i; // pdfkit cannot embed WebP
const JOB_ID = /^[a-z0-9]{10}$/;
const KEEP_FILE_MS = 30 * 60 * 1000;

// ---- Entries ----

async function exportEntries() {
  const { entries } = await readAllEntries();
  const order = (c) => (CATEGORIES.includes(c) ? CATEGORIES.indexOf(c) : CATEGORIES.length);
  return entries.sort(
    (a, b) => order(a.category) - order(b.category) || a.title.localeCompare(b.title, 'de', { sensitivity: 'base' }),
  );
}

const photoPath = (file) => path.join(config.dirs.photos, file);

/** Expected size of all photos in the PDF (compressed copies, see pdfPhotos.js). */
async function photoBytes(entries) {
  let total = 0;
  for (const e of entries) {
    for (const file of e.photos ?? []) {
      total += await pdfPhotoSizeEstimate(file);
    }
  }
  return total;
}

const dateText = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '–'
    : d.toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

function newDocument() {
  const doc = new PDFDocument({
    size: PAGE.size,
    margins: PAGE.margins,
    autoFirstPage: false,
    bufferPages: true, // needed to write the TOC and the footers afterwards
    info: { Title: 'Dokublattln – alle Einträge', Creator: 'Dokublattln' },
    lang: 'de-AT',
    displayTitle: true,
  });
  // Every text written or measured goes through printable(), so measuring and drawing agree
  for (const method of ['text', 'heightOfString', 'widthOfString']) {
    const original = doc[method].bind(doc);
    doc[method] = (text, ...rest) => original(typeof text === 'string' ? printable(text) : text, ...rest);
  }
  doc.registerFont('regular', FONTS.regular);
  doc.registerFont('bold', FONTS.bold);
  doc.registerFont('italic', FONTS.italic);
  doc.registerFont('boldItalic', FONTS.boldItalic);
  return doc;
}

// ---- Table of contents ----

// Two columns, so that the whole list usually fits on the first page.
const TOC_COLUMN_GAP = 26;
const TOC_COLUMN_WIDTH = (CONTENT_WIDTH - TOC_COLUMN_GAP) / 2;
const TOC_NUMBER_WIDTH = 22;
const TOC_FONT_SIZE = 9.5;

/**
 * Lays out the TOC from page 0 on. With draw=false it only counts the pages it needs,
 * so the entries can start after it; with draw=true it writes into those reserved pages.
 * Both runs use the same code, so the reserved page count always matches.
 */
function layoutToc(doc, entries, { draw, startPages = [], totalPages = 0, exportedAt }) {
  const left = PAGE.margins.left;
  let page = 0;
  let column = 0;
  let y = PAGE.margins.top;
  if (draw) doc.switchToPage(0);

  // Head (first page only)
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
      .text('Alle Einträge', left, y + 16, { lineBreak: false });
    const meta =
      `Inhaltsverzeichnis · exportiert am ${dateText(exportedAt)} · ${entries.length} ` +
      `${entries.length === 1 ? 'Eintrag' : 'Einträge'} · ${totalPages} Seiten`;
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
  let category = null;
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
          .text(`${category.toUpperCase()}${continued ? ' (FORTSETZUNG)' : ''}`, x, y, {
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
      doc.fillColor(COLOR.muted).text(String(startPages[i] + 1), x + TOC_COLUMN_WIDTH - TOC_NUMBER_WIDTH, y, {
        width: TOC_NUMBER_WIDTH,
        align: 'right',
        lineBreak: false,
      });
      doc.goTo(x, y - 2, TOC_COLUMN_WIDTH, rowHeight, `entry-${i}`); // the whole row is clickable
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
}

// ---- One entry ----

/** Starts a new page when less than `needed` points are left. */
function ensureSpace(doc, needed) {
  if (doc.y + needed > CONTENT_BOTTOM) doc.addPage();
}

function sectionHeading(doc, text) {
  ensureSpace(doc, 60);
  doc.moveDown(0.9);
  doc
    .font('bold')
    .fontSize(11.5)
    .fillColor(COLOR.primary)
    .text(text, PAGE.margins.left, doc.y, { width: CONTENT_WIDTH });
  doc.moveDown(0.25);
}

function bodyText(doc, text) {
  doc
    .font('regular')
    .fontSize(10.5)
    .fillColor(COLOR.text)
    .text(text || '–', PAGE.margins.left, doc.y, { width: CONTENT_WIDTH, lineGap: 2.5 });
}

async function renderEntry(doc, entry, { withImages, onPhoto }) {
  const x = PAGE.margins.left;
  doc
    .font('bold')
    .fontSize(9)
    .fillColor(COLOR.primary)
    .text(entry.category.toUpperCase(), x, PAGE.margins.top, { characterSpacing: 0.8 });
  doc.moveDown(0.3);
  doc.font('bold').fontSize(18).fillColor(COLOR.text).text(entry.title, { width: CONTENT_WIDTH, lineGap: 1 });
  doc.moveDown(0.3);
  const dates =
    `Angelegt am ${dateText(entry.created)}` +
    (entry.updated && entry.updated !== entry.created ? ` · zuletzt geändert am ${dateText(entry.updated)}` : '');
  doc.font('regular').fontSize(9.5).fillColor(COLOR.muted).text(dates, { width: CONTENT_WIDTH });
  if (entry.tags?.length) doc.text(`Tags: ${entry.tags.join(', ')}`, { width: CONTENT_WIDTH });

  if (entry.review) {
    doc.moveDown(0.5);
    doc
      .font('bold')
      .fontSize(10)
      .fillColor(COLOR.warning)
      .text(`Zu kontrollieren${entry.review.note ? `: ${entry.review.note}` : ''}`, { width: CONTENT_WIDTH });
  }

  doc.moveDown(0.6);
  doc
    .moveTo(x, doc.y)
    .lineTo(x + CONTENT_WIDTH, doc.y)
    .lineWidth(0.75)
    .strokeColor(COLOR.border)
    .stroke();

  sectionHeading(doc, 'Beschreibung');
  bodyText(doc, entry.description);

  const photos = entry.photos ?? [];
  sectionHeading(doc, photos.length > 1 ? 'Text von den Fotos' : photos.length ? 'Text vom Foto' : 'Weitere Inhalte');
  renderMarkdown(doc, entry.ocrText, {
    x,
    width: CONTENT_WIDTH,
    top: PAGE.margins.top,
    bottom: CONTENT_BOTTOM,
    colors: MARKDOWN_COLORS,
  });

  if (entry.links?.length) {
    sectionHeading(doc, 'Links');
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
    sectionHeading(doc, 'PDF-Anhänge');
    doc.font('regular').fontSize(10.5).fillColor(COLOR.text);
    for (const a of entry.attachments) doc.text(`• ${a.name}`, x, doc.y, { width: CONTENT_WIDTH });
    doc
      .font('regular')
      .fontSize(9)
      .fillColor(COLOR.muted)
      .text('Der Inhalt der Anhänge ist nicht eingebettet; sie sind in Dokublattln abrufbar.', {
        width: CONTENT_WIDTH,
      });
  }

  if (photos.length) {
    sectionHeading(doc, photos.length > 1 ? 'Fotos' : 'Foto');
    for (const [i, file] of photos.entries()) {
      await renderPhoto(doc, file, { index: i, count: photos.length, withImages });
      await onPhoto?.(file);
    }
  }
}

async function renderPhoto(doc, file, { index, count, withImages }) {
  const x = PAGE.margins.left;
  const caption = count > 1 ? `Foto ${index + 1} von ${count}` : '';
  const captionSpace = caption ? 18 : 6;
  let data = null;
  // Layout only (page count): the original is enough – the compressed copy has the same proportions
  // and is already turned upright (EXIF), which the code below does for the original as well.
  // Embedding: the compressed copy, so the PDF stays small.
  if (EMBEDDABLE.test(file)) {
    data = withImages ? await pdfPhotoBuffer(file) : await fsp.readFile(photoPath(file)).catch(() => null);
  }

  if (!data) {
    ensureSpace(doc, 30);
    const reason = EMBEDDABLE.test(file) ? 'Datei fehlt' : 'Format kann im PDF nicht dargestellt werden';
    doc
      .font('regular')
      .fontSize(9.5)
      .fillColor(COLOR.muted)
      .text(`${caption || 'Foto'}: ${reason} – bitte in Dokublattln ansehen.`, x, doc.y, { width: CONTENT_WIDTH });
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
}

// ---- Whole document ----

function drawFooters(doc, exportedAt) {
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // writing into the margin must not create a new page
    doc.font('regular').fontSize(8).fillColor(COLOR.muted);
    doc.text(`Dokublattln · Gesamtexport vom ${dateText(exportedAt)}`, PAGE.margins.left, FOOTER_Y, {
      width: CONTENT_WIDTH,
      lineBreak: false,
    });
    doc.text(`Seite ${i + 1} von ${count}`, PAGE.margins.left, FOOTER_Y, {
      width: CONTENT_WIDTH,
      align: 'right',
      lineBreak: false,
    });
    doc.page.margins.bottom = bottom;
  }
}

/**
 * Lays out the whole export into `doc`. Returns the total page count.
 * onEntry(i) is awaited after each entry (progress + cancel check), onPhoto(file) after each photo.
 */
async function layoutExport(doc, entries, { withImages, exportedAt, onEntry, onPhoto }) {
  const tocPages = layoutToc(doc, entries, { draw: false });
  for (let i = 0; i < tocPages; i++) doc.addPage();
  doc.outline.addItem('Inhalt', { pageNumber: 0 });

  const startPages = [];
  let categoryOutline = null;
  let category = null;
  for (const [i, entry] of entries.entries()) {
    doc.addPage();
    startPages.push(doc.bufferedPageRange().count - 1);
    doc.addNamedDestination(`entry-${i}`);
    if (entry.category !== category) {
      category = entry.category;
      categoryOutline = doc.outline.addItem(category);
    }
    categoryOutline.addItem(entry.title);
    await renderEntry(doc, entry, { withImages, onPhoto });
    await onEntry?.(i);
  }

  const totalPages = doc.bufferedPageRange().count;
  layoutToc(doc, entries, { draw: true, startPages, totalPages, exportedAt });
  drawFooters(doc, exportedAt);
  return { totalPages, tocPages };
}

// ---- Info for the export page (dry run, cached) ----

let infoCache = { key: null, value: null };

export async function exportInfo() {
  const entries = await exportEntries();
  const key = JSON.stringify(entries.map((e) => [e.id, e.updated, e.photos]));
  if (infoCache.key === key) return infoCache.value;

  const doc = newDocument();
  const { totalPages, tocPages } = await layoutExport(doc, entries, { withImages: false, exportedAt: new Date() });
  const photoCount = entries.reduce((n, e) => n + (e.photos?.length ?? 0), 0);
  // Photos are embedded as compressed JPEG copies (pdfPhotos.js); they still dominate the file size.
  const estimatedBytes = (await photoBytes(entries)) + 150_000 + entries.length * 4_000;
  const value = { entries: entries.length, pages: totalPages, tocPages, photos: photoCount, estimatedBytes };
  infoCache = { key, value };
  return value;
}

// ---- Export job (one at a time, progress polled by the client) ----

let job = null;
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

function publicJob(j) {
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
}

async function removeFile(j) {
  clearTimeout(j?.cleanupTimer);
  if (j?.file) await fsp.rm(j.file, { force: true }).catch(() => {});
}

export async function startExport() {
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
    file: path.join(os.tmpdir(), `${FILE_PREFIX}${id}.pdf`),
  };
  runExport(job); // runs in the background; the client polls exportStatus()
  return publicJob(job);
}

async function runExport(j) {
  let doc = null;
  let out = null;
  try {
    const entries = await exportEntries();
    j.entriesTotal = entries.length;
    await prunePdfPhotoCache(); // copies of deleted photos

    // Progress units: photo bytes dominate the work; each entry counts at least a little.
    const sizes = new Map();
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

    doc = newDocument();
    out = fs.createWriteStream(j.file);
    out.on('error', (err) => {
      j.writeError = err; // reported below; an unhandled stream error would stop the whole server
    });
    doc.pipe(out);
    const breath = () => new Promise((resolve) => setImmediate(resolve)); // lets status requests through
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
}

function findJob(id) {
  if (!JOB_ID.test(String(id)) || job?.id !== id) throw new UserError('Diesen Export gibt es nicht (mehr).', 404);
  return job;
}

export const exportStatus = (id) => publicJob(findJob(id));

export function cancelExport(id) {
  const j = findJob(id);
  if (j.status === 'running') j.cancelled = true;
  return publicJob(j);
}

/** Path of the finished file, or a UserError. */
export function exportFile(id) {
  const j = findJob(id);
  if (j.status !== 'done') throw new UserError('Der Export ist noch nicht fertig.', 409);
  const date = new Date(j.startedAt);
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return { file: j.file, name: `${stamp}_dokublattln_alle_eintraege.pdf` };
}
