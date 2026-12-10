// Entry ↔ Markdown file. The files are the source of truth and stay editable by hand;
// format: see README ("Ein Eintrag als Datei").

import YAML, { type Scalar, type YAMLSeq } from 'yaml';
import type { Attachment, Entry, Link, Review } from '#shared/types.ts';

type Meta = Record<string, unknown>;
const isObject = (value: unknown): value is Meta => Boolean(value) && typeof value === 'object';

export const HEADING_DESCRIPTION = '## Description';
export const HEADING_TEXT = '## Text';

export const entryToMarkdown = (e: Entry): string => {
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
  (doc.get('tags', true) as YAMLSeq<Scalar>).flow = true; // tags on one line: [a, b] instead of a list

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
};

export const splitFrontMatter = (content: string): { meta: Meta; body: string } => {
  const text = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error('front matter (--- … ---) is missing');
  const meta: unknown = YAML.parse(match[1] ?? '');
  return { meta: isObject(meta) ? meta : {}, body: match[2] ?? '' };
};

/** Deliberately lenient (CRLF, tags as text, missing sections), since files may be edited by hand. */
export const markdownToEntry = (content: string): Entry => {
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
};

export const tagsAsList = (value: unknown): string[] => {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(',');
  const tags = raw.map((t) => String(t).trim()).filter(Boolean);
  const seen = new Set<string>();
  return tags.filter((t) => {
    const key = t.toLocaleLowerCase('de');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const photosAsList = (meta: Meta): string[] => {
  const raw = meta.photos ?? meta.photo;
  const list = (Array.isArray(raw) ? raw : [raw]).filter((f) => f && typeof f !== 'object').map(String);
  return [...new Set(list)];
};

const attachmentsAsList = (value: unknown): Attachment[] => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((a): a is Meta => isObject(a) && Boolean(a.file))
    .map((a) => ({ file: String(a.file), name: String(a.name ?? a.file) }));
};

const linksAsList = (value: unknown): Link[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((l: unknown) => (typeof l === 'string' ? { url: l } : l))
    .filter((l): l is Meta => isObject(l) && /^https?:\/\//i.test(String(l.url ?? '').trim()))
    .map((l) => ({ url: String(l.url).trim(), label: String(l.label ?? '').trim() }));
};

const readReview = (value: unknown): Review | null => {
  if (!value) return null;
  if (!isObject(value)) return { flaggedAt: '', note: '' };
  return { flaggedAt: String(value.flaggedAt ?? ''), note: String(value.note ?? '').trim() };
};

const readSections = (body: string): { description: string; ocrText: string } => {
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
};
