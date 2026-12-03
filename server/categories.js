// Add, change and delete categories. Renaming or deleting rewrites the affected Markdown files.

import { UserError } from './errors.js';
import { countCategories } from './db.js';
import { moveCategory } from './entries.js';
import { readCategories, sameName, writeCategories } from './categoryStore.js';
import { CATEGORY_ICONS, CATEGORY_TONES, MAX_CATEGORIES, MAX_CATEGORY_NAME_LENGTH } from '../shared/categories.js';

// One change at a time – a rename touches many files
let queue = Promise.resolve();
function serialized(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export function listCategories() {
  const counts = countCategories();
  return readCategories().map((c) => ({ ...c, count: counts[c.name] ?? 0 }));
}

function cleanName(raw) {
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
}

function cleanLook(raw, current = { icon: 'folder', tone: 'gray' }) {
  const icon = raw.icon ?? current.icon;
  const tone = raw.tone ?? current.tone;
  if (!CATEGORY_ICONS.includes(icon)) throw new UserError('Bitte ein Symbol aus der Auswahl wählen.');
  if (!CATEGORY_TONES.includes(tone)) throw new UserError('Bitte eine Farbe aus der Auswahl wählen.');
  return { icon, tone };
}

function findCategory(list, name) {
  const found = list.find((c) => c.name === name);
  if (!found) throw new UserError('Diese Kategorie gibt es nicht (mehr).', 404);
  return found;
}

function checkUnique(list, name, except = null) {
  const other = list.find((c) => c !== except && sameName(c.name, name));
  if (other) throw new UserError(`Die Kategorie „${other.name}“ gibt es schon.`, 409);
}

export const createCategory = (raw = {}) =>
  serialized(async () => {
    const list = readCategories();
    if (list.length >= MAX_CATEGORIES) throw new UserError(`Höchstens ${MAX_CATEGORIES} Kategorien.`);
    const name = cleanName(raw.name);
    checkUnique(list, name);
    writeCategories([...list, { name, ...cleanLook(raw), isDefault: false }]);
    return listCategories();
  });

export const updateCategory = (oldName, raw = {}) =>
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
export const deleteCategory = (name, moveTo) =>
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
    await moveCategory(name, moveTo ?? list.find((c) => c.isDefault).name);
    writeCategories(list.filter((c) => c !== current));
    return listCategories();
  });
