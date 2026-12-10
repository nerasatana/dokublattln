// The categories themselves live in <data>/categories.json (server/categories.ts);
// these are the starting set and the choices for icon and colour. Values are UI text.

export const DEFAULT_CATEGORY = 'Sonstiges';

import type { Category } from './types.ts';

export const DEFAULT_CATEGORIES: Category[] = [
  { name: 'Ablauf', icon: 'list-checks', tone: 'violet' },
  { name: 'Gerät', icon: 'wrench', tone: 'blue' },
  { name: 'Hygiene', icon: 'droplets', tone: 'green' },
  { name: 'Kontakt', icon: 'phone', tone: 'orange' },
  { name: 'Notfall', icon: 'siren', tone: 'red' },
  { name: DEFAULT_CATEGORY, icon: 'folder', tone: 'gray', isDefault: true },
];

// Keys of the Lucide icons offered for categories (mapped to components in client/src/categoryStyle.tsx)
export const CATEGORY_ICONS = [
  'folder',
  'list-checks',
  'wrench',
  'droplets',
  'siren',
  'phone',
  'file-text',
  'clipboard-list',
  'shield-check',
  'heart-pulse',
  'pill',
  'stethoscope',
  'syringe',
  'thermometer',
  'building',
  'users',
  'calendar',
  'package',
  'truck',
  'laptop',
  'key-round',
  'book-open',
  'lightbulb',
  'euro',
] as const;

// Colour pairs defined in client/src/tokens.css (.tone-*), readable in light and dark mode
export const CATEGORY_TONES = ['blue', 'violet', 'green', 'red', 'orange', 'gray'] as const;

export const MAX_CATEGORY_NAME_LENGTH = 40;
export const MAX_CATEGORIES = 50;

const comparison = new Intl.Collator('de', { sensitivity: 'base', numeric: true }).compare;

export const sortAlphabetically = <T>(list: readonly T[], key: (item: T) => string = String): T[] => {
  return [...list].sort((a, b) => comparison(key(a), key(b)));
};
