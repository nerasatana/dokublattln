// Thin wrapper around fetch: on failure it always throws an Error with a readable message
// in the current language.
import i18n from './i18n.ts';
import type {
  AnalyzeResult,
  CategoryRequest,
  CategoryWithCount,
  Entry,
  EntryPage,
  EntryRequest,
  ExportInfo,
  ExportJob,
  Link,
  Neighbors,
  RemovalImpact,
  SearchResponse,
  SimilarEntry,
  Sort,
  TagGroup,
  TagGroupRequest,
  TagInfo,
  TagRequest,
  TrashContents,
  UploadedAttachment,
} from '#shared/types.ts';
import type { ErrorCode, ServerError } from '#shared/errors.ts';

/** Error with the HTTP status and the server's error code of the failed request (if there was an answer). */
export type ApiError = Error & { status?: number; code?: ErrorCode };

/** The text for an error code of the server; codes this client does not know get a general text. */
export const serverErrorText = ({ code, params = {} }: ServerError, status?: number): string => {
  const key = `serverErrors.${code}` as const;
  if (!i18n.exists(key)) return i18n.t('errors.unexpected', { status: status ?? '–' });
  const field = params.field && i18n.t(`fieldNames.${params.field}`);
  // i18next cannot narrow the result for a union of keys; every serverErrors key is a text
  return i18n.t(key, { replace: { ...params, ...(field ? { field } : {}) } }) as string;
};

const isServerError = (value: unknown): value is ServerError =>
  Boolean(value) && typeof value === 'object' && typeof (value as ServerError).code === 'string';

// The dev proxy did not reach the API server (connection reset, server restarting).
const GATEWAY_ERRORS = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [300, 1000, 2500];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// GET requests are retried on short connection problems; changes are not.
const fetchWithRetry = async (url: string, options: RequestInit): Promise<Response> => {
  const canRetry = (options.method ?? 'GET').toUpperCase() === 'GET';
  for (let attempt = 0; ; attempt++) {
    const last = !canRetry || attempt >= RETRY_DELAYS_MS.length;
    try {
      const response = await fetch(url, options);
      if (last || !GATEWAY_ERRORS.has(response.status)) return response;
    } catch (err) {
      if (last) throw err;
    }
    await wait(RETRY_DELAYS_MS[attempt] ?? 0);
  }
};

export const isNotFoundError = (err: unknown) => {
  const status = (err as ApiError | null)?.status;
  return status === 404 || status === 400;
};

// The answer is not checked at runtime: server and client are built from the same types.
const request = async <T>(url: string, options: RequestInit = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetchWithRetry(url, options);
  } catch {
    throw new Error(i18n.t('errors.serverUnreachable'));
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data: unknown = isJson ? await response.json() : null;

  if (!response.ok) {
    const error = (data as { error?: unknown } | null)?.error;
    if (!isServerError(error)) {
      if (GATEWAY_ERRORS.has(response.status)) throw new Error(i18n.t('errors.serverNotResponding'));
      throw Object.assign(new Error(i18n.t('errors.unexpected', { status: response.status })), {
        status: response.status,
      });
    }
    throw Object.assign(new Error(serverErrorText(error, response.status)), {
      status: response.status,
      code: error.code,
    });
  }
  return data as T;
};

const asJson = (method: string, data: unknown): RequestInit => {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
};

const entryUrl = (id: string) => `/api/entries/${encodeURIComponent(id)}`;

export const analyze = (photo: Blob, ocrImage?: Blob | null) => {
  const form = new FormData();
  form.append('photo', photo);
  if (ocrImage) form.append('ocrImage', ocrImage, 'ocr.png');
  return request<AnalyzeResult>('/api/analyze', { method: 'POST', body: form });
};

export const uploadPhotoOnly = (photo: Blob) => {
  const form = new FormData();
  form.append('photo', photo);
  return request<AnalyzeResult>('/api/analyze?ocr=no', { method: 'POST', body: form });
};

export const uploadAttachment = (file: Blob) => {
  const form = new FormData();
  form.append('pdf', file);
  return request<UploadedAttachment>('/api/attachments', { method: 'POST', body: form });
};

export const attachmentUrl = (file: string) => `/api/attachments/${encodeURIComponent(file)}`;

export const saveEntry = (data: EntryRequest) => request<Entry>('/api/entries', asJson('POST', data));
export const loadEntry = (id: string) => request<Entry>(entryUrl(id));
export const updateEntry = (id: string, data: EntryRequest) => request<Entry>(entryUrl(id), asJson('PUT', data));
export const deleteEntry = (id: string) => request<null>(entryUrl(id), { method: 'DELETE' });

export const flagForReview = (id: string, note: string) =>
  request<Entry>(`${entryUrl(id)}/review`, asJson('PUT', { note }));
export const saveLinks = (id: string, links: Partial<Link>[]) =>
  request<Entry>(`${entryUrl(id)}/links`, asJson('PUT', { links }));
export const saveTask = (id: string, index: number, checked: boolean) =>
  request<Entry>(`${entryUrl(id)}/tasks/${index}`, asJson('PUT', { checked }));
export const clearReview = (id: string) => request<Entry>(`${entryUrl(id)}/review`, { method: 'DELETE' });
export const completeReview = (id: string) => request<Entry>(`${entryUrl(id)}/review/done`, { method: 'POST' });
export const loadReviewCount = () => request<{ count: number }>('/api/review-count');
export const loadEntryPage = (page: number, pageSize: number, sort: Sort = 'newest') =>
  request<EntryPage>(`/api/entries?page=${page}&pageSize=${pageSize}&sort=${sort}`);

export const loadNeighbors = (id: string, sort: Sort = 'newest') =>
  request<Neighbors>(`/api/entries/${encodeURIComponent(id)}/neighbors?sort=${sort}`);

export const search = (q: string, category: string, tags: string[] = [], reviewOnly = false) => {
  const searchParams = new URLSearchParams();
  if (q) searchParams.set('q', q);
  if (category) searchParams.set('category', category);
  for (const t of tags) searchParams.append('tag', t);
  if (reviewOnly) searchParams.set('review', '1');
  return request<SearchResponse>(`/api/search?${searchParams}`);
};

export const loadTrash = () => request<TrashContents>('/api/trash');
export const loadTrashEntry = (id: string) => request<Entry>(`/api/trash/${encodeURIComponent(id)}`);
export const trashFileUrl = (file: string) => `/api/trash/file/${encodeURIComponent(file)}`;
export const restoreFromTrash = (id: string) =>
  request<Entry>(`/api/trash/${encodeURIComponent(id)}/restore`, { method: 'POST' });
export const purgeTrashEntry = (id: string) =>
  request<{ deletedFiles: number }>(`/api/trash/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const purgeTrashFile = (file: string) =>
  request<null>(`/api/trash/file/${encodeURIComponent(file)}`, { method: 'DELETE' });
export const emptyTrash = () => request<{ deletedFiles: number }>('/api/trash', { method: 'DELETE' });

export const searchSimilar = (data: { title: string; tags: string | string[]; text: string }) =>
  request<SimilarEntry[]>('/api/similar', asJson('POST', data));

const categoryUrl = (name: string) => `/api/categories/${encodeURIComponent(name)}`;
export const loadCategories = () => request<CategoryWithCount[]>('/api/categories');
export const createCategory = (data: CategoryRequest) =>
  request<CategoryWithCount[]>('/api/categories', asJson('POST', data));
export const updateCategory = (name: string, data: CategoryRequest) =>
  request<CategoryWithCount[]>(categoryUrl(name), asJson('PUT', data));
export const deleteCategory = (name: string, moveTo?: string | null) =>
  request<CategoryWithCount[]>(categoryUrl(name), asJson('DELETE', { moveTo }));

export const loadTags = () => request<TagInfo[]>('/api/tags');
export const loadTagGroups = () => request<TagGroup[]>('/api/tag-groups');
const tagUrl = (tag: string) => `/api/tags/${encodeURIComponent(tag)}`;
export const createTag = (data: TagRequest) => request<TagGroup[]>('/api/tags', asJson('POST', data));
export const updateTag = (tag: string, data: TagRequest) => request<TagGroup[]>(tagUrl(tag), asJson('PUT', data));
export const deleteTag = (tag: string, replaceWith?: string) =>
  request<TagGroup[]>(tagUrl(tag), asJson('DELETE', { replaceWith }));
const tagGroupUrl = (name: string) => `/api/tag-groups/${encodeURIComponent(name)}`;
export const createTagGroup = (data: TagGroupRequest) => request<TagGroup[]>('/api/tag-groups', asJson('POST', data));
export const updateTagGroup = (name: string, data: TagGroupRequest) =>
  request<TagGroup[]>(tagGroupUrl(name), asJson('PUT', data));
export const loadTagGroupImpact = (name: string) =>
  request<RemovalImpact & { tags: number }>(`${tagGroupUrl(name)}/impact`);
export const deleteTagGroup = (name: string, options: { deleteTags?: boolean; replaceWith?: string } = {}) =>
  request<TagGroup[]>(tagGroupUrl(name), asJson('DELETE', options));

export const photoUrl = (file: string) => `/api/photos/${encodeURIComponent(file)}`;
export const printPhotoUrl = (file: string) => `/api/photos/${encodeURIComponent(file)}/print`;

// The PDF is laid out in the UI language
const languageQuery = () => `language=${encodeURIComponent(i18n.resolvedLanguage ?? '')}`;
export const loadExportInfo = () => request<ExportInfo>(`/api/export/info?${languageQuery()}`);
export const startExport = () => request<ExportJob>(`/api/export?${languageQuery()}`, { method: 'POST' });
export const loadExportStatus = (id: string) => request<ExportJob>(`/api/export/${encodeURIComponent(id)}`);
export const cancelExport = (id: string) =>
  request<ExportJob>(`/api/export/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const exportFileUrl = (id: string) => `/api/export/${encodeURIComponent(id)}/file`;
