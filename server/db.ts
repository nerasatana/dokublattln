// Search index in SQLite – only an index, rebuilt from the Markdown files (hence no migrations).

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { config } from './config.ts';
import { sortAlphabetically } from '#shared/categories.ts';
import { escapeHtml } from '#shared/html.ts';
import { STOPWORDS } from './stopwords.ts';
import type {
  Attachment,
  Entry,
  EntryPage,
  EntryRef,
  EntrySummary,
  Neighbors,
  SearchResponse,
  SimilarEntry,
  TagInfo,
} from '#shared/types.ts';

type PdfText = Attachment & { text: string };

interface SummaryRow {
  id: string;
  title: string;
  category: string;
  tags: string;
  photo: string | null;
  photo_count: number;
  attachment_count: number;
  needs_review: number;
  created: string;
}

type SearchRow = SummaryRow & { snippet?: string; [alias: string]: string | number | null | undefined };

// node:sqlite returns untyped records; the column lists in the queries define their shape.
const typed = <T>(rows: unknown): T => rows as T;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS entries (
    id             TEXT PRIMARY KEY,
    title          TEXT NOT NULL,
    category       TEXT NOT NULL,
    tags           TEXT NOT NULL DEFAULT '',   -- comma-separated, e.g. "Küche, Wartung"
    description    TEXT NOT NULL DEFAULT '',
    ocr_text       TEXT NOT NULL DEFAULT '',
    photo          TEXT,                       -- first photo (card image)
    photo_count    INTEGER NOT NULL DEFAULT 0,
    attachment_count INTEGER NOT NULL DEFAULT 0,
    needs_review   INTEGER NOT NULL DEFAULT 0, -- 1 = flagged for review
    created        TEXT NOT NULL,
    updated        TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_category ON entries (category, created);

  -- One tag per row; tag_norm = lower case, so "Wartung" and "wartung" are the same.
  CREATE TABLE IF NOT EXISTS entry_tags (
    entry_id   TEXT NOT NULL,
    tag        TEXT NOT NULL,
    tag_norm   TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_tag_norm ON entry_tags (tag_norm);

  -- Column order matters for the bm25() weights. pdf_text = names + text of all PDFs.
  CREATE VIRTUAL TABLE IF NOT EXISTS entries_fts USING fts5(
    id UNINDEXED, title, tags, description, ocr_text, pdf_text,
    tokenize = 'unicode61 remove_diacritics 2'
  );

  -- Each PDF on its own – only to show WHICH PDF a match came from.
  CREATE VIRTUAL TABLE IF NOT EXISTS attachments_fts USING fts5(
    entry_id UNINDEXED, file UNINDEXED, name, text,
    tokenize = 'unicode61 remove_diacritics 2'
  );
`;

const PDF_COLUMN = 5;

// Snippet source: the first column with a match wins; title last (it is on the card anyway).
const SNIPPET_COLUMNS = [
  { column: 3, alias: 'a_description' },
  { column: 4, alias: 'a_ocr' },
  { column: PDF_COLUMN, alias: 'a_pdf' },
  { column: 2, alias: 'a_tags' },
  { column: 1, alias: 'a_title' },
];

let connection: DatabaseSync | null = null;

const db = (): DatabaseSync => {
  if (!connection) {
    fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
    connection = new DatabaseSync(config.dbFile);
    connection.exec('PRAGMA journal_mode = WAL'); // allows reading while writing
    connection.exec(SCHEMA);
  }
  return connection;
};

const transaction = <T>(fn: () => T): T => {
  db().exec('BEGIN');
  try {
    const result = fn();
    db().exec('COMMIT');
    return result;
  } catch (err) {
    db().exec('ROLLBACK');
    throw err;
  }
};

const insert = (e: Entry, pdfTexts: PdfText[] = []) => {
  const tags = e.tags.join(', ');
  // Link labels and addresses are searchable too (same low weight as PDF text)
  const linkText = (e.links ?? []).map((l) => `${l.label}\n${l.url}`).join('\n');
  const pdfText = [...pdfTexts.map((a) => `${a.name}\n${a.text}`), linkText].filter(Boolean).join('\n\n');

  db()
    .prepare(
      `INSERT INTO entries (id, title, category, tags, description, ocr_text, photo, photo_count, attachment_count, needs_review, created, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      e.id,
      e.title,
      e.category,
      tags,
      e.description,
      e.ocrText,
      e.photos[0] ?? null,
      e.photos.length,
      e.attachments.length,
      e.review ? 1 : 0,
      e.created,
      e.updated,
    );
  db()
    .prepare('INSERT INTO entries_fts (id, title, tags, description, ocr_text, pdf_text) VALUES (?, ?, ?, ?, ?, ?)')
    .run(e.id, e.title, tags, e.description, e.ocrText, pdfText);

  const insertAttachment = db().prepare('INSERT INTO attachments_fts (entry_id, file, name, text) VALUES (?, ?, ?, ?)');
  for (const a of pdfTexts) insertAttachment.run(e.id, a.file, a.name, a.text);

  const insertTag = db().prepare('INSERT INTO entry_tags (entry_id, tag, tag_norm) VALUES (?, ?, ?)');
  for (const t of e.tags) insertTag.run(e.id, t, normalizeTag(t));
};

const normalizeTag = (tag: string): string => {
  return String(tag).trim().toLocaleLowerCase('de');
};

const remove = (id: string) => {
  db().prepare('DELETE FROM entries WHERE id = ?').run(id);
  db().prepare('DELETE FROM entries_fts WHERE id = ?').run(id);
  db().prepare('DELETE FROM attachments_fts WHERE entry_id = ?').run(id);
  db().prepare('DELETE FROM entry_tags WHERE entry_id = ?').run(id);
};

export const writeToIndex = (entry: Entry, pdfTexts: PdfText[]) => {
  vocabulary = null;
  transaction(() => {
    remove(entry.id);
    insert(entry, pdfTexts);
  });
};

export const removeFromIndex = (id: string) => {
  vocabulary = null;
  transaction(() => remove(id));
};

export const rebuildIndex = (data: { entry: Entry; pdfTexts: PdfText[] }[]) => {
  vocabulary = null;
  transaction(() => {
    db().exec(
      'DROP TABLE IF EXISTS entries; DROP TABLE IF EXISTS entries_fts; DROP TABLE IF EXISTS attachments_fts; DROP TABLE IF EXISTS entry_tags;',
    );
    db().exec(SCHEMA);
    for (const { entry, pdfTexts } of data) insert(entry, pdfTexts);
  });
};

const rowToSummary = (z: SummaryRow): EntrySummary => {
  return {
    id: z.id,
    title: z.title,
    category: z.category,
    tags: z.tags ? z.tags.split(', ') : [],
    photo: z.photo,
    photoCount: z.photo_count,
    attachmentCount: z.attachment_count,
    needsReview: z.needs_review === 1,
    created: z.created,
  };
};

const SUMMARY_COLUMNS = 'id, title, category, tags, photo, photo_count, attachment_count, needs_review, created';

const orderClause = (sort: unknown): string => {
  return sort === 'oldest' ? 'created ASC, id ASC' : 'created DESC, id DESC';
};

export const entryPage = (page: number, pageSize: number, sort: unknown): EntryPage => {
  const { count: total } = typed<{ count: number }>(db().prepare('SELECT COUNT(*) AS count FROM entries').get());
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(page, 1), pageCount);
  const entries = typed<SummaryRow[]>(
    db()
      .prepare(`SELECT ${SUMMARY_COLUMNS} FROM entries ORDER BY ${orderClause(sort)} LIMIT ? OFFSET ?`)
      .all(pageSize, (current - 1) * pageSize),
  ).map(rowToSummary);
  return { entries, total, page: current, pageSize, pageCount, sort: sort === 'oldest' ? 'oldest' : 'newest' };
};

export const getNeighbors = (id: string, sort: unknown): Neighbors => {
  const rows = typed<(EntryRef & { pos: number; total: number })[]>(
    db()
      .prepare(
        `WITH ranked AS (
         SELECT id, title,
                ROW_NUMBER() OVER (ORDER BY ${orderClause(sort)}) AS pos,
                COUNT(*) OVER () AS total
         FROM entries
       )
       SELECT s.id, s.title, s.pos, s.total
       FROM ranked s, (SELECT pos FROM ranked WHERE id = :id) AS target
       WHERE s.pos BETWEEN target.pos - 1 AND target.pos + 1
       ORDER BY s.pos`,
      )
      .all({ id }),
  );

  const center = rows.find((z) => z.id === id);
  if (!center) return { position: null, total: 0, previous: null, next: null };
  const toShort = (z: EntryRef | undefined) => (z ? { id: z.id, title: z.title } : null);
  return {
    position: center.pos,
    total: center.total,
    previous: toShort(rows.find((z) => z.pos === center.pos - 1)),
    next: toShort(rows.find((z) => z.pos === center.pos + 1)),
  };
};

export const countNeedingReview = (): number => {
  return typed<{ count: number }>(db().prepare('SELECT COUNT(*) AS count FROM entries WHERE needs_review = 1').get())
    .count;
};

/** Tags of every entry: [{ id, title, tags: ['Küche'], keys: ['küche'] }, …] */
export interface EntryTags {
  id: string;
  title: string;
  tags: string[];
  keys: string[];
}

export const tagsPerEntry = (): EntryTags[] => {
  const byEntry = new Map<string, EntryTags>();
  const rows = typed<{ entry_id: string; title: string; tag: string; tag_norm: string }[]>(
    db()
      .prepare('SELECT t.entry_id, e.title, t.tag, t.tag_norm FROM entry_tags t JOIN entries e ON e.id = t.entry_id')
      .all(),
  );
  for (const z of rows) {
    const item = byEntry.get(z.entry_id) ?? { id: z.entry_id, title: z.title, tags: [], keys: [] };
    item.tags.push(z.tag);
    item.keys.push(z.tag_norm);
    byEntry.set(z.entry_id, item);
  }
  return [...byEntry.values()];
};

export const countCategories = (): Record<string, number> => {
  const counts: Record<string, number> = {};
  const rows = db().prepare('SELECT category, COUNT(*) AS count FROM entries GROUP BY category').all();
  for (const z of typed<{ category: string; count: number }[]>(rows)) {
    counts[z.category] = z.count;
  }
  return counts;
};

/** If a tag exists in several spellings, the most frequent one is shown. only = entries with no other tag. */
export const getAllTags = (): TagInfo[] => {
  const rows = db()
    .prepare(
      `SELECT tag_norm,
              (SELECT t2.tag FROM entry_tags t2 WHERE t2.tag_norm = t.tag_norm
               GROUP BY t2.tag ORDER BY COUNT(*) DESC, t2.tag LIMIT 1) AS tag,
              COUNT(DISTINCT entry_id) AS count,
              SUM((SELECT COUNT(*) FROM entry_tags t3 WHERE t3.entry_id = t.entry_id) = 1) AS only
       FROM entry_tags t
       GROUP BY tag_norm`,
    )
    .all();
  const tags = typed<TagInfo[]>(rows).map((z) => ({ tag: z.tag, count: z.count, only: z.only }));
  // Sort in JavaScript, not SQL: SQLite would put umlauts at the end.
  return sortAlphabetically(tags, (t) => t.tag);
};

const MAX_RESULTS = 50;
// Control characters as placeholders for <mark> in snippet(): they never occur in text
// and survive HTML escaping.
const MARK_START = '\u0002';
const MARK_END = '\u0003';

// 'Gerät wartu' → '"Gerät"* "wartu"*' (prefix search, all words must occur).
// Only letters/digits are kept – so no FTS syntax can be injected.
export const buildFtsQuery = (inputText: string): string => {
  const words = inputText.normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];
  return words
    .slice(0, 10)
    .map((w) => `"${w}"*`)
    .join(' ');
};

/** Escape first, then insert only our <mark> tags. */
const snippetToHtml = (text: string | null | undefined): string => {
  return escapeHtml(text ?? '')
    .replaceAll(MARK_START, '<mark>')
    .replaceAll(MARK_END, '</mark>')
    .replace(/\s+/g, ' ')
    .trim();
};

const pdfSource = (entryId: string, ftsQuery: string): string => {
  const z = typed<{ name: string } | undefined>(
    db()
      .prepare(
        `SELECT name FROM attachments_fts
       WHERE attachments_fts MATCH ? AND entry_id = ?
       ORDER BY bm25(attachments_fts) LIMIT 1`,
      )
      .get(ftsQuery, entryId),
  );
  return z?.name ?? 'PDF-Anhang';
};

// tagMatches: SQL counting how many selected tags an entry has (for sorting).
interface Filter {
  sql: string;
  values: Record<string, SQLInputValue>;
  tagMatches: string | null;
}

const filterConditions = (category: string, tags: string[], reviewOnly: boolean): Filter => {
  const parts: string[] = [];
  const values: Record<string, SQLInputValue> = {};
  if (reviewOnly) parts.push('AND e.needs_review = 1');
  if (category) {
    parts.push('AND e.category = :category');
    values.category = category;
  }
  let tagMatches: string | null = null;
  if (tags.length) {
    const placeholders = tags.map((tag, i) => {
      values[`t${i}`] = normalizeTag(tag);
      return `:t${i}`;
    });
    const list = placeholders.join(', ');
    parts.push(`AND e.id IN (SELECT entry_id FROM entry_tags WHERE tag_norm IN (${list}))`);
    tagMatches = `(SELECT COUNT(DISTINCT tag_norm) FROM entry_tags WHERE entry_id = e.id AND tag_norm IN (${list}))`;
  }
  return { sql: parts.join(' '), values, tagMatches };
};

const SNIPPET_FALLBACK = "substr(CASE WHEN e.description <> '' THEN e.description ELSE e.ocr_text END, 1, 160)";

// Titles containing every search word anywhere – also inside compound words, which FTS can't find.
// Words under 3 letters only count at a word start ("m" would match almost every title).
const titleMatchIds = (q: string, filter: Filter): Map<string, number> => {
  const words = (buildFtsQuery(q).match(/"[^"]+"/g) ?? []).map((w) => normalizeWord(w.slice(1, -1)));
  if (!words.length) return new Map();
  const rows = typed<EntryRef[]>(
    db().prepare(`SELECT e.id, e.title FROM entries e WHERE 1 = 1 ${filter.sql}`).all(filter.values),
  );
  const hits = (title: string, w: string) =>
    w.length >= 3 ? title.includes(w) : wordsIn(title).some((t) => t.startsWith(w));
  const result = new Map<string, number>();
  for (const z of rows) {
    const title = normalizeWord(z.title);
    if (!words.every((w) => hits(title, w))) continue;
    const titleWords = new Set(wordsIn(title));
    result.set(z.id, words.filter((w) => titleWords.has(w)).length);
  }
  return result;
};

// If nothing is found because of a typo, the search is repeated with the closest known spelling
// (`corrected` then holds the text actually used).
export interface SearchQuery {
  q?: string;
  category?: string;
  tags?: string[];
  reviewOnly?: boolean;
}

export const search = ({ q = '', category = '', tags = [], reviewOnly = false }: SearchQuery): SearchResponse => {
  const filter = filterConditions(category, tags, reviewOnly);
  const result = runSearch(q, filter);
  if (result.results.length > 0 || !q) return result;

  const corrected = correctSpelling(q);
  if (corrected === q) return result;
  const retry = runSearch(corrected, filter);
  return retry.results.length > 0 ? { ...retry, corrected } : result;
};

// bm25 weights: title 10, tags 5, description 2, text/PDF 1 (leading 0 = id). Lower = better.
const runSearch = (q: string, filter: Filter): SearchResponse => {
  const ftsQuery = buildFtsQuery(q);
  let rows: SearchRow[];

  if (ftsQuery) {
    const ftsRows = typed<SearchRow[]>(
      db()
        .prepare(
          `SELECT e.id, e.title, e.category, e.tags, e.photo, e.photo_count, e.attachment_count, e.needs_review, e.created,
                ${SNIPPET_COLUMNS.map((s) => `snippet(entries_fts, ${s.column}, :start, :end, '…', 16) AS ${s.alias}`).join(',\n                ')},
                bm25(entries_fts, 0, 10, 5, 2, 1, 1) AS score
         FROM entries_fts
         JOIN entries e ON e.id = entries_fts.id
         WHERE entries_fts MATCH :ftsQuery ${filter.sql}
         ORDER BY score
         LIMIT :limit`,
        )
        .all({ start: MARK_START, end: MARK_END, ftsQuery, ...filter.values, limit: MAX_RESULTS + 1 }),
    );

    // Title hits first, then the other FTS hits.
    const inTitle = titleMatchIds(q, filter);
    const ftsIds = new Set(ftsRows.map((z) => z.id));
    const missing = [...inTitle.keys()].filter((id) => !ftsIds.has(id));
    const titleOnly = missing.length
      ? typed<SearchRow[]>(
          db()
            .prepare(
              `SELECT ${SUMMARY_COLUMNS}, ${SNIPPET_FALLBACK} AS snippet
             FROM entries e
             WHERE e.id IN (${missing.map(() => '?').join(', ')})
             ORDER BY e.created DESC`,
            )
            .all(...missing),
        )
      : [];
    const titleRows = [...ftsRows.filter((z) => inTitle.has(z.id)), ...titleOnly].sort(
      (a, b) => (inTitle.get(b.id) ?? 0) - (inTitle.get(a.id) ?? 0),
    );
    rows = [...titleRows, ...ftsRows.filter((z) => !inTitle.has(z.id))];
  } else if (filter.sql) {
    rows = typed<SearchRow[]>(
      db()
        .prepare(
          `SELECT ${SUMMARY_COLUMNS},
                ${SNIPPET_FALLBACK} AS snippet
         FROM entries e
         WHERE 1 = 1 ${filter.sql}
         ORDER BY ${filter.tagMatches ? `${filter.tagMatches} DESC, ` : ''}e.created DESC
         LIMIT :limit`,
        )
        .all({ ...filter.values, limit: MAX_RESULTS + 1 }),
    );
  } else {
    return { results: [], truncated: false };
  }

  return {
    results: rows.slice(0, MAX_RESULTS).map((z) => {
      const source = ftsQuery ? SNIPPET_COLUMNS.find((s) => String(z[s.alias] ?? '').includes(MARK_START)) : null;
      return {
        ...rowToSummary(z),
        snippet: snippetToHtml(source ? String(z[source.alias] ?? '') : z.snippet),
        fromPdf: source?.column === PDF_COLUMN ? pdfSource(z.id, ftsQuery) : null,
      };
    }),
    truncated: rows.length > MAX_RESULTS,
  };
};

// All indexed words with their most frequent spelling – built on demand, dropped on index changes.
interface Word {
  norm: string;
  entries: number;
  spelling: string;
}

let vocabulary: Word[] | null = null;

const getVocabulary = (): Word[] => {
  if (vocabulary) return vocabulary;
  const words = new Map<string, { spellings: Map<string, number>; entries: number }>();
  const rows = db().prepare('SELECT title, tags, description, ocr_text, pdf_text FROM entries_fts').all();
  for (const z of typed<Record<string, string>[]>(rows)) {
    const seen = new Set<string>();
    for (const word of wordsIn([z.title, z.tags, z.description, z.ocr_text, z.pdf_text].join(' '))) {
      const norm = normalizeWord(word);
      if (norm.length < 3 || /^\d+$/.test(norm)) continue;
      let entry = words.get(norm);
      if (!entry) words.set(norm, (entry = { spellings: new Map(), entries: 0 }));
      entry.spellings.set(word, (entry.spellings.get(word) ?? 0) + 1);
      if (!seen.has(norm)) {
        seen.add(norm);
        entry.entries++;
      }
    }
  }
  vocabulary = [...words].map(([norm, { spellings, entries }]) => ({
    norm,
    entries,
    spelling: [...spellings].sort((a, b) => b[1] - a[1])[0]?.[0] ?? norm,
  }));
  return vocabulary;
};

/** Edit distance with swapped neighbours as one step ("Sterlisator" → "Sterilisator": 1). */
export const editDistance = (a: string, b: string): number => {
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
};

const allowedTypos = (length: number) => (length < 4 ? 0 : length < 8 ? 1 : 2);

// Closest known word for one that occurs nowhere in the index (or null); from 5 letters on also
// compared with word beginnings. Ties: fewer typos, whole word, more entries.
const closestWord = (norm: string, words: Word[]): string | null => {
  const max = allowedTypos(norm.length);
  if (max === 0 || /^\d+$/.test(norm)) return null;
  if (words.some((w) => w.norm.includes(norm))) return null; // known, also inside compound words

  let best: { word: Word; distance: number; beginning: boolean } | null = null;
  for (const w of words) {
    let distance = Math.abs(w.norm.length - norm.length) <= max ? editDistance(norm, w.norm) : Infinity;
    let beginning = false;
    // Beginnings only with the same first letter – saves time, typos there are rare
    if (distance > max && norm.length >= 5 && w.norm.length > norm.length && w.norm[0] === norm[0]) {
      for (let n = norm.length - 1; n <= norm.length + 1; n++) {
        const d = editDistance(norm, w.norm.slice(0, n));
        if (d < distance) [distance, beginning] = [d, true];
      }
    }
    if (distance > max) continue;
    const better =
      !best ||
      distance < best.distance ||
      (distance === best.distance && !beginning && best.beginning) ||
      (distance === best.distance && beginning === best.beginning && w.entries > best.word.entries);
    if (better) best = { word: w, distance, beginning };
  }
  return best?.word.spelling ?? null;
};

export const correctSpelling = (q: string): string => {
  const words = getVocabulary();
  return q.replace(/[\p{L}\p{N}]+/gu, (word) => closestWord(normalizeWord(word), words) ?? word);
};

const normalizeWord = (word: string): string => {
  return word.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '');
};

const wordsIn = (text: string | null | undefined): string[] =>
  (text ?? '').normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];

/** Simple German stemming: "kontrollieren" also finds "Kontrolle". */
const stem = (norm: string): string => {
  if (norm.length < 6) return norm;
  for (const suffix of ['ieren', 'ungen', 'ung', 'en', 'er', 'e', 'n', 's']) {
    if (norm.endsWith(suffix) && norm.length - suffix.length >= 5) return norm.slice(0, -suffix.length);
  }
  return norm;
};

type KeywordSource = 'title' | 'tag' | 'text';
interface Keyword {
  word: string;
  stem: string;
  source: KeywordSource;
}

const keywords = ({ title, tags, text }: { title: string; tags: string[]; text: string }): Keyword[] => {
  const seen = new Map<string, Keyword>();
  const take = (word: string, source: KeywordSource) => {
    const norm = normalizeWord(word);
    if (norm.length < 3 || STOPWORDS.has(norm) || /^\d+$/.test(norm)) return;
    const s = stem(norm);
    if (!seen.has(s)) seen.set(s, { word, stem: s, source });
  };

  wordsIn(title).forEach((w) => take(w, 'title'));
  tags.flatMap(wordsIn).forEach((w) => take(w, 'tag'));

  const frequency = new Map<string, { word: string; count: number }>();
  for (const word of wordsIn(text)) {
    const norm = normalizeWord(word);
    if (norm.length < 5 || STOPWORDS.has(norm)) continue;
    const entry = frequency.get(norm) ?? { word, count: 0 };
    entry.count++;
    frequency.set(norm, entry);
  }
  [...frequency.values()]
    .sort((a, b) => b.count - a.count || b.word.length - a.word.length)
    .slice(0, 8)
    .forEach((e) => take(e.word, 'text'));

  return [...seen.values()].slice(0, 15);
};

// "Similar" only if a longer title word is in both titles, or ≥ 2 terms are shared with one
// from title/tags – so common words in the body text alone never trigger it.
export const similarEntries = ({
  title = '',
  tags = [],
  text = '',
}: {
  title?: string;
  tags?: string[];
  text?: string;
}): SimilarEntry[] => {
  const words = keywords({ title, tags, text });
  if (words.length === 0) return [];

  // Long stems as prefix (kontroll* → Kontrolle), short words exact (EKG)
  const ftsQuery = words.map((w) => (w.stem.length >= 5 ? `"${w.stem}"*` : `"${w.stem}"`)).join(' OR ');

  type Candidate = SummaryRow & Record<'description' | 'ocr_text' | 'pdf_text', string> & { score: number };
  const candidates = typed<Candidate[]>(
    db()
      .prepare(
        `SELECT e.id, e.title, e.category, e.tags, e.photo, e.photo_count, e.attachment_count, e.created,
              e.description, e.ocr_text, entries_fts.pdf_text,
              bm25(entries_fts, 0, 10, 5, 2, 1, 1) AS score
       FROM entries_fts
       JOIN entries e ON e.id = entries_fts.id
       WHERE entries_fts MATCH :ftsQuery
       ORDER BY score
       LIMIT 15`,
      )
      .all({ ftsQuery }),
  );

  const wordSetOf = (...texts: string[]) => new Set(wordsIn(texts.join(' ')).map(normalizeWord));
  const contains = (wordSet: Set<string>, w: Keyword) =>
    w.stem.length >= 5 ? [...wordSet].some((v) => v.startsWith(w.stem)) : wordSet.has(w.stem);

  return candidates
    .map((z) => {
      const head = wordSetOf(z.title, z.tags);
      const allWords = wordSetOf(z.title, z.tags, z.description, z.ocr_text, z.pdf_text);
      const shared = words.filter((w) => contains(allWords, w));
      const isStrong = shared.some((w) => w.source !== 'text' || contains(head, w));
      const titleMatches = shared.some(
        (w) => w.source === 'title' && w.stem.length >= 5 && contains(wordSetOf(z.title), w),
      );
      return { z, shared, similar: titleMatches || (shared.length >= 2 && isStrong) };
    })
    .filter((k) => k.similar)
    .sort((a, b) => b.shared.length - a.shared.length || a.z.score - b.z.score)
    .slice(0, 3)
    .map(({ z, shared }) => ({ ...rowToSummary(z), shared: shared.map((w) => w.word) }));
};

export const closeDb = () => {
  connection?.close();
  connection = null;
};
