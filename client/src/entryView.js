// Start page: entries as tiles ("cards") or as a compact list; remembered in the browser.
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'doku-entry-view';
const listeners = new Set();
let current = read();

function read() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'list' ? 'list' : 'cards';
  } catch {
    return 'cards'; // e.g. private mode with blocked storage
  }
}

export function setEntryView(view) {
  current = view === 'list' ? 'list' : 'cards';
  try {
    localStorage.setItem(STORAGE_KEY, current);
  } catch {
    // not storable – applies until reload
  }
  for (const listener of listeners) listener();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useEntryView = () => useSyncExternalStore(subscribe, () => current);
