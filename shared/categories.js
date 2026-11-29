// Alphabetical – this order is used everywhere. Values are UI text.
export const CATEGORIES = ['Ablauf', 'Gerät', 'Hygiene', 'Kontakt', 'Notfall', 'Sonstiges'];

const comparison = new Intl.Collator('de', { sensitivity: 'base', numeric: true }).compare;

export function sortAlphabetically(list, key = (x) => x) {
  return [...list].sort((a, b) => comparison(key(a), key(b)));
}

export const DEFAULT_CATEGORY = 'Sonstiges';
