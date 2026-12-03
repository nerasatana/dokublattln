// Rename, merge and delete tags. Tags only live in the entries, so every change rewrites their files.

import { UserError } from './errors.js';
import { getAllTags } from './db.js';
import { rewriteEntries } from './entries.js';
import { tagsAsList } from './markdown.js';
import { groupTags, renameInGroups } from './tagGroups.js';
import { MAX_TAG_LENGTH } from '../shared/limits.js';

const key = (t) => t.toLocaleLowerCase('de');

// One change at a time – each one touches many files
let queue = Promise.resolve();
function serialized(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export const listTagGroups = () => groupTags(getAllTags());

function cleanTag(raw, field = 'Name') {
  if (raw != null && typeof raw !== 'string') throw new UserError(`Das Feld „${field}“ hat ein ungültiges Format.`);
  const tag = (raw ?? '')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!tag) throw new UserError('Bitte einen Namen für den Tag eingeben.');
  if (tag.includes(',')) throw new UserError('Ein Tag darf kein Komma enthalten.');
  if (tag.length > MAX_TAG_LENGTH) throw new UserError(`Der Tag ist zu lang (maximal ${MAX_TAG_LENGTH} Zeichen).`);
  return tag;
}

function findTag(name) {
  const found = typeof name === 'string' && getAllTags().find((t) => key(t.tag) === key(name));
  if (!found) throw new UserError('Diesen Tag gibt es nicht (mehr).', 404);
  return found;
}

/** A name that another tag already has merges both; all spellings become the new name. */
export const renameTag = (oldName, raw = {}) =>
  serialized(async () => {
    const current = findTag(oldName);
    const name = cleanTag(raw.name);
    const keys = new Set([key(current.tag), key(name)]);
    await rewriteEntries((entry) =>
      entry.tags.some((t) => keys.has(key(t)))
        ? { ...entry, tags: tagsAsList(entry.tags.map((t) => (keys.has(key(t)) ? name : t))) }
        : null,
    );
    renameInGroups(current.tag, name);
    return listTagGroups();
  });

/** replaceWith: the tag for entries that would be left without any (required if there are some). */
export const deleteTag = (name, replaceWith) =>
  serialized(async () => {
    const current = findTag(name);
    const replacement = replaceWith ? cleanTag(replaceWith, 'Ersatz-Tag') : '';
    if (replacement && key(replacement) === key(current.tag)) {
      throw new UserError('Der Ersatz-Tag muss sich vom gelöschten Tag unterscheiden.');
    }
    if (current.only > 0 && !replacement) {
      throw new UserError('Bitte einen Ersatz-Tag für die Einträge wählen, die sonst keinen Tag mehr hätten.');
    }
    await rewriteEntries((entry) => {
      if (!entry.tags.some((t) => key(t) === key(current.tag))) return null;
      const tags = entry.tags.filter((t) => key(t) !== key(current.tag));
      return { ...entry, tags: tags.length || !replacement ? tags : [replacement] };
    });
    renameInGroups(current.tag, null);
    return listTagGroups();
  });
