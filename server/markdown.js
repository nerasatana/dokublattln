// Entry ↔ Markdown file. The files are the source of truth and stay editable by hand;
// format: see README ("Ein Eintrag als Datei").

import YAML from 'yaml';

export const HEADING_DESCRIPTION = '## Description';
export const HEADING_TEXT = '## Text';

export function entryToMarkdown(e) {
  const doc = new YAML.Document({
    id: e.id,
    title: e.title,
    category: e.category,
    tags: e.tags,
    created: e.created,
    updated: e.updated,
    ...(e.photos.length ? { photos: e.photos } : {}),
    ...(e.attachments.length ? { attachments: e.attachments.map(({ file, name }) => ({ file, name })) } : {}),
    ...(e.links?.length ? { links: e.links.map(({ url, label }) => (label ? { url, label } : { url })) } : {}),
    ...(e.review
      ? { review: { flaggedAt: e.review.flaggedAt, ...(e.review.note ? { note: e.review.note } : {}) } }
      : {}),
    ...(e.lastReviewed ? { lastReviewed: e.lastReviewed } : {}),
  });
  doc.get('tags', true).flow = true; // tags on one line: [a, b] instead of a list

  return [
    '---',
    doc.toString().trimEnd(),
    '---',
    '',
    HEADING_DESCRIPTION,
    '',
    e.description,
    '',
    HEADING_TEXT,
    '',
    e.ocrText,
    '',
  ].join('\n');
}

/** Splits a file into its YAML front matter (parsed) and body. */
export function splitFrontMatter(content) {
  const text = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'); // drop a byte order mark, LF line ends
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error('front matter (--- … ---) is missing');
  return { meta: YAML.parse(match[1]) ?? {}, body: match[2] };
}

/** Deliberately lenient (CRLF, tags as text, missing sections), since files may be edited by hand. */
export function markdownToEntry(content) {
  const { meta, body } = splitFrontMatter(content);
  const { description, ocrText } = readSections(body);

  return {
    id: String(meta.id ?? ''),
    title: String(meta.title ?? '').trim(),
    category: String(meta.category ?? '').trim(),
    tags: tagsAsList(meta.tags),
    created: String(meta.created ?? ''),
    updated: String(meta.updated ?? meta.created ?? ''),
    photos: photosAsList(meta),
    attachments: attachmentsAsList(meta.attachments),
    links: linksAsList(meta.links),
    review: readReview(meta.review),
    lastReviewed: meta.lastReviewed ? String(meta.lastReviewed) : null,
    description,
    ocrText,
  };
}

export function tagsAsList(value) {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(',');
  const tags = raw.map((t) => String(t).trim()).filter(Boolean);
  // Drop duplicates ignoring case; the first spelling wins
  const seen = new Set();
  return tags.filter((t) => {
    const key = t.toLocaleLowerCase('de');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** `photos` (list); older files have a single `photo`. */
function photosAsList(meta) {
  const raw = meta.photos ?? meta.photo;
  const list = (Array.isArray(raw) ? raw : [raw]).filter((f) => f && typeof f !== 'object').map(String);
  return [...new Set(list)];
}

function attachmentsAsList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((a) => a && typeof a === 'object' && a.file)
    .map((a) => ({ file: String(a.file), name: String(a.name ?? a.file) }));
}

/** [{ url, label }]; a hand-written plain list of addresses works too. Only http(s). */
function linksAsList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((l) => (typeof l === 'string' ? { url: l } : l))
    .filter((l) => l && typeof l === 'object' && /^https?:\/\//i.test(String(l.url ?? '').trim()))
    .map((l) => ({ url: String(l.url).trim(), label: String(l.label ?? '').trim() }));
}

/** { flaggedAt, note } or null; a hand-written "review: true" also counts as flagged. */
function readReview(value) {
  if (!value) return null;
  if (typeof value !== 'object') return { flaggedAt: '', note: '' };
  return { flaggedAt: String(value.flaggedAt ?? ''), note: String(value.note ?? '').trim() };
}

function readSections(body) {
  const lines = body.split('\n');
  const iDescription = lines.findIndex((l) => l.trim() === HEADING_DESCRIPTION);
  const iText = lines.findIndex((l, i) => i > iDescription && l.trim() === HEADING_TEXT);

  // File without our headings (e.g. written by hand): everything is description.
  if (iDescription === -1 && iText === -1) {
    return { description: body.trim(), ocrText: '' };
  }
  const description =
    iDescription === -1
      ? ''
      : lines
          .slice(iDescription + 1, iText === -1 ? undefined : iText)
          .join('\n')
          .trim();
  const ocrText =
    iText === -1
      ? ''
      : lines
          .slice(iText + 1)
          .join('\n')
          .trim();
  return { description, ocrText };
}
