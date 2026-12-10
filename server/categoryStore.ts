// Reads and writes <data>/categories.json. The file is the source of truth (like the Markdown files),
// so it is read on every use – changes made by hand count at once. Missing file = default categories.

import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';
import {
  CATEGORY_ICONS,
  CATEGORY_TONES,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY,
  sortAlphabetically,
} from '#shared/categories.ts';
import type { Category } from '#shared/types.ts';
import { errorCode, errorMessage } from './errors.ts';

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => Boolean(value) && typeof value === 'object';

const filePath = () => path.join(config.dataPath, 'categories.json');

export const sameName = (a: string, b: string) => a.toLocaleLowerCase('de') === b.toLocaleLowerCase('de');

// Tolerates hand edits: unknown icons/colours fall back, duplicates are dropped, there is always one default.
const normalize = (data: unknown): Category[] => {
  const list: Category[] = [];
  const items = Array.isArray(data) ? data.filter(isRaw) : [];
  for (const c of items) {
    const name = typeof c.name === 'string' ? c.name.trim() : '';
    if (!name || list.some((x) => sameName(x.name, name))) continue;
    list.push({
      name,
      icon: typeof c.icon === 'string' && (CATEGORY_ICONS as readonly string[]).includes(c.icon) ? c.icon : 'folder',
      tone: typeof c.tone === 'string' && (CATEGORY_TONES as readonly string[]).includes(c.tone) ? c.tone : 'gray',
      isDefault: false,
    });
  }
  const flagged = items.find((c) => c.isDefault === true);
  const fallback =
    list.find((c) => flagged && c.name === String(flagged.name).trim()) ??
    list.find((c) => c.name === DEFAULT_CATEGORY);
  if (fallback) fallback.isDefault = true;
  else list.push({ name: DEFAULT_CATEGORY, icon: 'folder', tone: 'gray', isDefault: true });
  return sortAlphabetically(list, (c) => c.name);
};

/** All categories, alphabetical: { name, icon, tone, isDefault } */
export const readCategories = (): Category[] => {
  let text: string;
  try {
    text = fs.readFileSync(filePath(), 'utf8');
  } catch (err) {
    if (errorCode(err) !== 'ENOENT') throw err;
    writeCategories(DEFAULT_CATEGORIES);
    return normalize(DEFAULT_CATEGORIES);
  }
  try {
    return normalize(JSON.parse(text));
  } catch (err) {
    throw new Error(`categories.json is not valid JSON: ${errorMessage(err)}`, { cause: err });
  }
};

export const writeCategories = (list: Category[]) => {
  const data = sortAlphabetically(list, (c) => c.name).map(({ name, icon, tone, isDefault }) => ({
    name,
    icon,
    tone,
    ...(isDefault ? { isDefault: true } : {}),
  }));
  fs.mkdirSync(path.dirname(filePath()), { recursive: true });
  const tmp = `${filePath()}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, filePath());
};

export const categoryNames = () => readCategories().map((c) => c.name);
export const isCategory = (name: unknown): name is string => typeof name === 'string' && categoryNames().includes(name);
export const defaultCategory = (): string => readCategories().find((c) => c.isDefault)?.name ?? DEFAULT_CATEGORY;
