// Drafts of the entry form in the browser (localStorage), so a closed tab or a crash loses nothing.
// Only a convenience: without storage (private mode, blocked site data) the form works the same.
// Only text is kept – photos and PDFs are files on the server and stay as they are.

const PREFIX = 'doku-draft:';
const MAX_AGE_DAYS = 30;

/** { values, base, saved } or null. Drafts older than MAX_AGE_DAYS are removed on the way. */
export function loadDraft(key) {
  try {
    removeOldDrafts();
    const draft = JSON.parse(localStorage.getItem(PREFIX + key));
    return draft && typeof draft.values === 'object' ? draft : null;
  } catch {
    return null;
  }
}

/** base: what the draft started from (the entry's "updated" time), to notice later changes */
export function saveDraft(key, values, base = null) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ values, base, saved: new Date().toISOString() }));
  } catch {
    // storage full or blocked – the draft is only a convenience
  }
}

export function removeDraft(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // see saveDraft
  }
}

function removeOldDrafts() {
  const limit = Date.now() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(PREFIX)) continue;
    let saved = NaN;
    try {
      saved = Date.parse(JSON.parse(localStorage.getItem(key))?.saved);
    } catch {
      // unreadable → remove
    }
    if (!(saved > limit)) localStorage.removeItem(key);
  }
}
