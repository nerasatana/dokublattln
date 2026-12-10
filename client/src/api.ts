// Thin wrapper around fetch: on failure it always throws an Error with a readable message.
import i18n from './i18n.ts';

// The dev proxy did not reach the API server (connection reset, server restarting).
const GATEWAY_ERRORS = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [300, 1000, 2500];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// GET requests are retried on short connection problems; changes are not.
async function fetchWithRetry(url, options) {
  const canRetry = (options.method ?? 'GET').toUpperCase() === 'GET';
  for (let attempt = 0; ; attempt++) {
    const last = !canRetry || attempt >= RETRY_DELAYS_MS.length;
    try {
      const response = await fetch(url, options);
      if (last || !GATEWAY_ERRORS.has(response.status)) return response;
    } catch (err) {
      if (last) throw err;
    }
    await wait(RETRY_DELAYS_MS[attempt]);
  }
}

export const isNotFoundError = (err) => err?.status === 404 || err?.status === 400;

async function request(url, options = {}) {
  let response;
  try {
    response = await fetchWithRetry(url, options);
  } catch {
    throw new Error(i18n.t('errors.serverUnreachable'));
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    if (!data?.error && GATEWAY_ERRORS.has(response.status)) {
      throw new Error(i18n.t('errors.serverNotResponding'));
    }
    throw Object.assign(new Error(data?.error ?? i18n.t('errors.unexpected', { status: response.status })), {
      status: response.status,
    });
  }
  return data;
}

function asJson(method, data) {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
}

const entryUrl = (id) => `/api/entries/${encodeURIComponent(id)}`;

export function analyze(photo, ocrImage) {
  const form = new FormData();
  form.append('photo', photo);
  if (ocrImage) form.append('ocrImage', ocrImage, 'ocr.png');
  return request('/api/analyze', { method: 'POST', body: form });
}

export function uploadPhotoOnly(photo) {
  const form = new FormData();
  form.append('photo', photo);
  return request('/api/analyze?ocr=no', { method: 'POST', body: form });
}

export function uploadAttachment(file) {
  const form = new FormData();
  form.append('pdf', file);
  return request('/api/attachments', { method: 'POST', body: form });
}

export const attachmentUrl = (file) => `/api/attachments/${encodeURIComponent(file)}`;

export const saveEntry = (data) => request('/api/entries', asJson('POST', data));
export const loadEntry = (id) => request(entryUrl(id));
export const updateEntry = (id, data) => request(entryUrl(id), asJson('PUT', data));
export const deleteEntry = (id) => request(entryUrl(id), { method: 'DELETE' });

export const flagForReview = (id, note) => request(`${entryUrl(id)}/review`, asJson('PUT', { note }));
export const saveLinks = (id, links) => request(`${entryUrl(id)}/links`, asJson('PUT', { links }));
export const saveTask = (id, index, checked) => request(`${entryUrl(id)}/tasks/${index}`, asJson('PUT', { checked }));
export const clearReview = (id) => request(`${entryUrl(id)}/review`, { method: 'DELETE' });
export const completeReview = (id) => request(`${entryUrl(id)}/review/done`, { method: 'POST' });
export const loadReviewCount = () => request('/api/review-count');
export const loadEntryPage = (page, pageSize, sort = 'newest') =>
  request(`/api/entries?page=${page}&pageSize=${pageSize}&sort=${sort}`);

export const loadNeighbors = (id, sort = 'newest') =>
  request(`/api/entries/${encodeURIComponent(id)}/neighbors?sort=${sort}`);

export function search(q, category, tags = [], reviewOnly = false) {
  const searchParams = new URLSearchParams();
  if (q) searchParams.set('q', q);
  if (category) searchParams.set('category', category);
  for (const t of tags) searchParams.append('tag', t);
  if (reviewOnly) searchParams.set('review', '1');
  return request(`/api/search?${searchParams}`);
}

export const loadTrash = () => request('/api/trash');
export const loadTrashEntry = (id) => request(`/api/trash/${encodeURIComponent(id)}`);
export const trashFileUrl = (file) => `/api/trash/file/${encodeURIComponent(file)}`;
export const restoreFromTrash = (id) => request(`/api/trash/${encodeURIComponent(id)}/restore`, { method: 'POST' });
export const purgeTrashEntry = (id) => request(`/api/trash/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const purgeTrashFile = (file) => request(`/api/trash/file/${encodeURIComponent(file)}`, { method: 'DELETE' });
export const emptyTrash = () => request('/api/trash', { method: 'DELETE' });

export const searchSimilar = (data) => request('/api/similar', asJson('POST', data));

const categoryUrl = (name) => `/api/categories/${encodeURIComponent(name)}`;
export const loadCategories = () => request('/api/categories');
export const createCategory = (data) => request('/api/categories', asJson('POST', data));
export const updateCategory = (name, data) => request(categoryUrl(name), asJson('PUT', data));
export const deleteCategory = (name, moveTo) => request(categoryUrl(name), asJson('DELETE', { moveTo }));

export const loadTags = () => request('/api/tags');
export const loadTagGroups = () => request('/api/tag-groups');
const tagUrl = (tag) => `/api/tags/${encodeURIComponent(tag)}`;
export const createTag = (data) => request('/api/tags', asJson('POST', data));
export const updateTag = (tag, data) => request(tagUrl(tag), asJson('PUT', data));
export const deleteTag = (tag, replaceWith) => request(tagUrl(tag), asJson('DELETE', { replaceWith }));
const tagGroupUrl = (name) => `/api/tag-groups/${encodeURIComponent(name)}`;
export const createTagGroup = (data) => request('/api/tag-groups', asJson('POST', data));
export const updateTagGroup = (name, data) => request(tagGroupUrl(name), asJson('PUT', data));
export const loadTagGroupImpact = (name) => request(`${tagGroupUrl(name)}/impact`);
export const deleteTagGroup = (name, options = {}) => request(tagGroupUrl(name), asJson('DELETE', options));

export const photoUrl = (file) => `/api/photos/${encodeURIComponent(file)}`;
export const printPhotoUrl = (file) => `/api/photos/${encodeURIComponent(file)}/print`;

// The PDF is laid out in the UI language
const languageQuery = () => `language=${encodeURIComponent(i18n.resolvedLanguage)}`;
export const loadExportInfo = () => request(`/api/export/info?${languageQuery()}`);
export const startExport = () => request(`/api/export?${languageQuery()}`, { method: 'POST' });
export const loadExportStatus = (id) => request(`/api/export/${encodeURIComponent(id)}`);
export const cancelExport = (id) => request(`/api/export/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const exportFileUrl = (id) => `/api/export/${encodeURIComponent(id)}/file`;
