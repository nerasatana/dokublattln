// Data model shared by server and client (as stored in the Markdown files and sent by the API).
import type { ErrorCode, PdfNote } from './errors.ts';

export interface Attachment {
  file: string;
  name: string;
}

export interface Link {
  url: string;
  label: string;
}

export interface Review {
  flaggedAt: string;
  note: string;
}

export interface Entry {
  id: string;
  title: string;
  category: string;
  tags: string[];
  created: string;
  updated: string;
  photos: string[];
  attachments: Attachment[];
  links: Link[];
  review: Review | null;
  lastReviewed: string | null;
  description: string;
  ocrText: string;
  /** Hash of the file content, to detect conflicting edits. */
  version?: string;
}

export interface Category {
  name: string;
  icon: string;
  tone: string;
  isDefault?: boolean;
}

export interface CategoryWithCount extends Category {
  count: number;
}

export interface TagInfo {
  tag: string;
  /** Entries with this tag. */
  count: number;
  /** Entries with no other tag. */
  only: number;
}

export interface TagGroup {
  name: string;
  icon: string;
  tags: TagInfo[];
  isOther?: boolean;
}

/** What removing tags would do: entries losing a tag, and those left without any. */
export interface RemovalImpact {
  entries: number;
  orphans: number;
  orphanEntries: (EntryRef & { tags: string[] })[];
}

export type Sort = 'newest' | 'oldest';

/** One entry in lists and search results (from the index). */
export interface EntrySummary {
  id: string;
  title: string;
  category: string;
  tags: string[];
  photo: string | null;
  photoCount: number;
  attachmentCount: number;
  needsReview: boolean;
  created: string;
}

export interface EntryPage {
  entries: EntrySummary[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  sort: Sort;
}

export interface SearchResult extends EntrySummary {
  /** HTML with <mark> around the matches, everything else escaped. */
  snippet: string;
  /** Name of the PDF the match came from. */
  fromPdf: string | null;
}

export interface SearchResponse {
  results: SearchResult[];
  truncated: boolean;
  /** The corrected search text, if the search was repeated with it. */
  corrected?: string;
}

export interface SimilarEntry extends EntrySummary {
  shared: string[];
}

export interface EntryRef {
  id: string;
  title: string;
}

export interface Neighbors {
  position: number | null;
  total: number;
  previous: EntryRef | null;
  next: EntryRef | null;
}

/** What a full PDF export would contain (measured without the photos). */
export interface ExportInfo {
  entries: number;
  pages: number;
  tocPages: number;
  photos: number;
  estimatedBytes: number;
}

export interface ExportJob {
  id: string;
  status: 'running' | 'done' | 'error' | 'cancelled';
  phase: 'prepare' | 'entries' | 'finish';
  entriesDone: number;
  entriesTotal: number;
  /** 0–1 */
  progress: number;
  elapsedMs: number;
  pages: number | null;
  bytes: number | null;
  error: ErrorCode | null;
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

/** Photo or PDF removed while editing an entry that still exists. */
export interface OrphanFile {
  file: string;
  kind: 'pdf' | 'photo';
  size: number;
  deletedAt: string;
}

export interface TrashContents {
  entries: TrashEntrySummary[];
  orphanFiles: OrphanFile[];
}

/** Answer to a photo upload; with OCR unless `noOcr`. */
export interface AnalyzeResult {
  inboxId: string;
  noOcr?: boolean;
  readable: boolean | null;
  confidence?: number;
  text: string;
  rawText: string;
  suggestedTitle: string;
  durationMs: number;
}

export interface UploadedAttachment {
  inboxId: string;
  name: string;
  size: number;
  pages: number;
  textFound: boolean;
  note: PdfNote;
}

/** Attachment in a save request: `file` = keep, `inboxId` = newly uploaded. */
export type AttachmentRequest = { file: string; name: string } | { inboxId: string; name: string };
/** Photo in a save request, in display order: `file` = keep, `inboxId` = newly uploaded. */
export type PhotoRequest = { file: string } | { inboxId: string };

/** Body of POST /api/entries and PUT /api/entries/:id. */
export interface EntryRequest {
  title: string;
  category: string;
  /** A list, or the form's text form "a, b" */
  tags: string | string[];
  description: string;
  ocrText: string;
  attachments: AttachmentRequest[];
  photos: PhotoRequest[];
  /** Missing = keep the existing links. */
  links?: Link[];
  /** Version the form was loaded with (edit only). */
  version?: string;
}

export interface CategoryRequest {
  name?: string;
  icon?: string;
  tone?: string;
}

export interface TagRequest {
  name?: string;
  /** '' = no group */
  group?: string;
}

export interface TagGroupRequest {
  name?: string;
  icon?: string;
}
