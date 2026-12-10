// Tiles ("cards") or a compact list, chosen per page (entries, categories, tags); remembered in the browser.
import { useSyncExternalStore } from 'react';

export type View = 'cards' | 'list';
type Page = 'entry' | 'category' | 'tag';

const listeners = new Set<() => void>();
const current: Partial<Record<Page, View>> = {};

const storageKey = (page: Page) => `doku-${page}-view`;

const read = (page: Page): View => {
  try {
    return localStorage.getItem(storageKey(page)) === 'list' ? 'list' : 'cards';
  } catch {
    return 'cards'; // e.g. private mode with blocked storage
  }
};

export const setViewPreference = (page: Page, view: View) => {
  const value = view === 'list' ? 'list' : 'cards';
  current[page] = value;
  try {
    localStorage.setItem(storageKey(page), value);
  } catch {
    // not storable – applies until reload
  }
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** page: 'entry', 'category' or 'tag' */
export const useViewPreference = (page: Page): View => {
  return useSyncExternalStore(subscribe, () => (current[page] ??= read(page)));
};
