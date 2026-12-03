// Reads and writes <data>/categories.json. The file is the source of truth (like the Markdown files),
// so it is read on every use – changes made by hand count at once. Missing file = default categories.

import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import {
  CATEGORY_ICONS,
  CATEGORY_TONES,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY,
  sortAlphabetically,
} from '../shared/categories.js';

const filePath = () => path.join(config.dataPath, 'categories.json');

export const sameName = (a, b) => a.toLocaleLowerCase('de') === b.toLocaleLowerCase('de');

// Tolerates hand edits: unknown icons/colours fall back, duplicates are dropped, there is always one default.
function normalize(data) {
  const list = [];
  for (const c of Array.isArray(data) ? data : []) {
    const name = typeof c?.name === 'string' ? c.name.trim() : '';
    if (!name || list.some((x) => sameName(x.name, name))) continue;
    list.push({
      name,
      icon: CATEGORY_ICONS.includes(c.icon) ? c.icon : 'folder',
      tone: CATEGORY_TONES.includes(c.tone) ? c.tone : 'gray',
      isDefault: false,
    });
  }
  const flagged = Array.isArray(data) ? data.find((c) => c?.isDefault === true) : null;
  const fallback =
    list.find((c) => flagged && c.name === String(flagged.name).trim()) ??
    list.find((c) => c.name === DEFAULT_CATEGORY);
  if (fallback) fallback.isDefault = true;
  else list.push({ name: DEFAULT_CATEGORY, icon: 'folder', tone: 'gray', isDefault: true });
  return sortAlphabetically(list, (c) => c.name);
}

/** All categories, alphabetical: { name, icon, tone, isDefault } */
export function readCategories() {
  let text;
  try {
    text = fs.readFileSync(filePath(), 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    writeCategories(DEFAULT_CATEGORIES);
    return normalize(DEFAULT_CATEGORIES);
  }
  try {
    return normalize(JSON.parse(text));
  } catch (err) {
    throw new Error(`categories.json is not valid JSON: ${err.message}`, { cause: err });
  }
}

export function writeCategories(list) {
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
}

export const categoryNames = () => readCategories().map((c) => c.name);
export const isCategory = (name) => typeof name === 'string' && categoryNames().includes(name);
export const defaultCategory = () => readCategories().find((c) => c.isDefault).name;
