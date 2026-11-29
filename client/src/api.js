// Thin wrapper around fetch: on failure it always throws an Error with a German message for the UI.

// 502/503/504 = the dev proxy did not reach the API server (connection reset, server restarting).
const GATEWAY_ERRORS = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [300, 1000, 2500];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reading requests (GET) are retried a few times on short connection problems; changes are not. */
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

/** The requested thing isn't there (404) or the ID is invalid (400) – pages then show the 404 page */
export const isNotFoundError = (err) => err?.status === 404 || err?.status === 400;

async function request(url, options = {}) {
  let response;
  try {
    response = await fetchWithRetry(url, options);
  } catch {
    throw new Error('Der Server ist nicht erreichbar. Läuft „npm run dev“?');
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    if (!data?.error && GATEWAY_ERRORS.has(response.status)) {
      throw new Error('Der Server antwortet gerade nicht. Bitte kurz warten und die Seite neu laden.');
    }
    // status lets pages react to specific cases (e.g. 404 → "entry not found" page)
    throw Object.assign(new Error(data?.error ?? `Unerwarteter Fehler (Status ${response.status}).`), {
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

// ---- "Needs review" flag ----
export const flagForReview = (id, note) => request(`${entryUrl(id)}/review`, asJson('PUT', { note }));
/** links: [{ url, label }] – replaces all web links of the entry */
export const saveLinks = (id, links) => request(`${entryUrl(id)}/links`, asJson('PUT', { links }));
export const clearReview = (id) => request(`${entryUrl(id)}/review`, { method: 'DELETE' });
export const completeReview = (id) => request(`${entryUrl(id)}/review/done`, { method: 'POST' });
export const loadReviewCount = () => request('/api/review-count');
/** { entries, total, page, pageSize, pageCount, sort } – all entries; sort 'newest' or 'oldest' */
export const loadEntryPage = (page, pageSize, sort = 'newest') =>
  request(`/api/entries?page=${page}&pageSize=${pageSize}&sort=${sort}`);

export const loadNeighbors = (id, sort = 'newest') =>
  request(`/api/entries/${encodeURIComponent(id)}/neighbors?sort=${sort}`);

/** results[].snippet is HTML escaped by the server, with <mark> */
/** from/to: local days "YYYY-MM-DD" (both inclusive) – sent as the times where those days start and end */
export function search({ q = '', category = '', tags = [], reviewOnly = false, from = '', to = '' }) {
  const searchParams = new URLSearchParams();
  if (q) searchParams.set('q', q);
  if (category) searchParams.set('category', category);
  for (const t of tags) searchParams.append('tag', t);
  if (reviewOnly) searchParams.set('review', '1');
  if (from) searchParams.set('from', dayStart(from).toISOString());
  if (to) {
    const end = dayStart(to);
    end.setDate(end.getDate() + 1); // up to the start of the next day
    searchParams.set('to', end.toISOString());
  }
  return request(`/api/search?${searchParams}`);
}

/** "2026-11-29" → midnight of that day in local time */
const dayStart = (day) => new Date(`${day}T00:00`);

// ---- Trash ----
export const loadTrash = () => request('/api/trash');
export const loadTrashEntry = (id) => request(`/api/trash/${encodeURIComponent(id)}`);
export const trashFileUrl = (file) => `/api/trash/file/${encodeURIComponent(file)}`;
export const restoreFromTrash = (id) => request(`/api/trash/${encodeURIComponent(id)}/restore`, { method: 'POST' });
export const purgeTrashEntry = (id) => request(`/api/trash/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const purgeTrashFile = (file) => request(`/api/trash/file/${encodeURIComponent(file)}`, { method: 'DELETE' });
export const emptyTrash = () => request('/api/trash', { method: 'DELETE' });

export const searchSimilar = (data) => request('/api/similar', asJson('POST', data));

/** [{ name, icon, tags: [{ tag, count }] }] – tags by parent group, see data/tag-groups.yaml */
export const loadTagGroups = () => request('/api/tag-groups');

export const photoUrl = (file) => `/api/photos/${encodeURIComponent(file)}`;
/** Smaller copy for printing / "Als PDF speichern" */
export const printPhotoUrl = (file) => `/api/photos/${encodeURIComponent(file)}/print`;

// Export of all entries as one PDF (runs on the server; the page polls the progress)
export const loadExportInfo = () => request('/api/export/info');
export const startExport = () => request('/api/export', { method: 'POST' });
export const loadExportStatus = (id) => request(`/api/export/${encodeURIComponent(id)}`);
export const cancelExport = (id) => request(`/api/export/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const exportFileUrl = (id) => `/api/export/${encodeURIComponent(id)}/file`;
