// Tiles ("cards") or a compact list, chosen per page (entries, categories, tags); remembered in the browser.
import { useSyncExternalStore } from 'react';

const listeners = new Set();
const current = {};

const storageKey = (page) => `doku-${page}-view`;

function read(page) {
  try {
    return localStorage.getItem(storageKey(page)) === 'list' ? 'list' : 'cards';
  } catch {
    return 'cards'; // e.g. private mode with blocked storage
  }
}

export function setViewPreference(page, view) {
  current[page] = view === 'list' ? 'list' : 'cards';
  try {
    localStorage.setItem(storageKey(page), current[page]);
  } catch {
    // not storable – applies until reload
  }
  for (const listener of listeners) listener();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** page: 'entry', 'category' or 'tag' */
export function useViewPreference(page) {
  return useSyncExternalStore(subscribe, () => (current[page] ??= read(page)));
}
