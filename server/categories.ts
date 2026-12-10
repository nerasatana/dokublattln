// Add, change and delete categories. Renaming or deleting rewrites the affected Markdown files.

import { UserError } from './errors.ts';
import { countCategories } from './db.ts';
import { moveCategory } from './entries.ts';
import { readCategories, sameName, writeCategories } from './categoryStore.ts';
import {
  CATEGORY_ICONS,
  CATEGORY_TONES,
  DEFAULT_CATEGORY,
  MAX_CATEGORIES,
  MAX_CATEGORY_NAME_LENGTH,
} from '#shared/categories.ts';
import type { Category, CategoryWithCount } from '#shared/types.ts';

type Raw = Record<string, unknown>;

// One change at a time – a rename touches many files
let queue: Promise<unknown> = Promise.resolve();
const serialized = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

export const listCategories = (): CategoryWithCount[] => {
  const counts = countCategories();
  return readCategories().map((c) => ({ ...c, count: counts[c.name] ?? 0 }));
};

const cleanName = (raw: unknown): string => {
  if (raw != null && typeof raw !== 'string') throw new UserError('Der Name hat ein ungültiges Format.');
  const name = (raw ?? '')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!name) throw new UserError('Bitte einen Namen für die Kategorie eingeben.');
  if (name.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new UserError(`Der Name ist zu lang (maximal ${MAX_CATEGORY_NAME_LENGTH} Zeichen).`);
  }
  return name;
};

const cleanLook = (raw: Raw, current = { icon: 'folder', tone: 'gray' }): { icon: string; tone: string } => {
  const icon = raw.icon ?? current.icon;
  const tone = raw.tone ?? current.tone;
  if (typeof icon !== 'string' || !(CATEGORY_ICONS as readonly string[]).includes(icon))
    throw new UserError('Bitte ein Symbol aus der Auswahl wählen.');
  if (typeof tone !== 'string' || !(CATEGORY_TONES as readonly string[]).includes(tone))
    throw new UserError('Bitte eine Farbe aus der Auswahl wählen.');
  return { icon, tone };
};

const findCategory = (list: Category[], name: string): Category => {
  const found = list.find((c) => c.name === name);
  if (!found) throw new UserError('Diese Kategorie gibt es nicht (mehr).', 404);
  return found;
};

const checkUnique = (list: Category[], name: string, except: Category | null = null) => {
  const other = list.find((c) => c !== except && sameName(c.name, name));
  if (other) throw new UserError(`Die Kategorie „${other.name}“ gibt es schon.`, 409);
};

export const createCategory = (raw: Raw = {}) =>
  serialized(async () => {
    const list = readCategories();
    if (list.length >= MAX_CATEGORIES) throw new UserError(`Höchstens ${MAX_CATEGORIES} Kategorien.`);
    const name = cleanName(raw.name);
    checkUnique(list, name);
    writeCategories([...list, { name, ...cleanLook(raw), isDefault: false }]);
    return listCategories();
  });

export const updateCategory = (oldName: string, raw: Raw = {}) =>
  serialized(async () => {
    const list = readCategories();
    const current = findCategory(list, oldName);
    const name = raw.name === undefined ? current.name : cleanName(raw.name);
    checkUnique(list, name, current);
    const updated = { ...current, name, ...cleanLook(raw, current) };

    if (name !== current.name) {
      // Both names stay valid until every entry is moved, so an interruption leaves no unknown category
      writeCategories([...list, { ...updated, isDefault: false }]);
      await moveCategory(current.name, name);
    }
    writeCategories(list.map((c) => (c === current ? updated : c)));
    return listCategories();
  });

/** moveTo: where the entries of the deleted category go (required if it still has entries). */
export const deleteCategory = (name: string, moveTo: string | null | undefined) =>
  serialized(async () => {
    const list = readCategories();
    const current = findCategory(list, name);
    if (current.isDefault) throw new UserError('Die Standardkategorie kann nicht gelöscht werden, nur umbenannt.');

    const used = (countCategories()[name] ?? 0) > 0;
    if (used && !moveTo) throw new UserError('Bitte wählen, in welche Kategorie die Einträge verschoben werden.');
    if (moveTo != null && (moveTo === name || !list.some((c) => c.name === moveTo))) {
      throw new UserError('Bitte eine gültige Zielkategorie wählen.');
    }
    // Also moves entries in the trash
    await moveCategory(name, moveTo ?? list.find((c) => c.isDefault)?.name ?? DEFAULT_CATEGORY);
    writeCategories(list.filter((c) => c !== current));
    return listCategories();
  });
