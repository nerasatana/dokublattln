// Shared by server and frontend. Alphabetical – this order is used everywhere. Values are UI text.
export const CATEGORIES = ['Ablauf', 'Gerät', 'Hygiene', 'Kontakt', 'Notfall', 'Sonstiges'];

// German collation: "Ä" sorts with "A", case is ignored.
const comparison = new Intl.Collator('de', { sensitivity: 'base', numeric: true }).compare;

/** With a key, e.g. sortAlphabetically(list, (x) => x.tag) */
export function sortAlphabetically(list, key = (x) => x) {
  return [...list].sort((a, b) => comparison(key(a), key(b)));
}

export const DEFAULT_CATEGORY = 'Sonstiges';
