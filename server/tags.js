// Add, rename, merge and delete tags. Used tags live in the entries, so changes rewrite their files;
// tags added on the tag page are also kept in <data>/tags.json, so they exist without any entry.

import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { UserError } from './errors.js';
import { getAllTags } from './db.js';
import { rewriteEntries } from './entries.js';
import { tagsAsList } from './markdown.js';
import {
  checkGroup,
  createGroup,
  deleteGroup,
  groupTags,
  renameInGroups,
  setTagGroup,
  updateGroup,
} from './tagGroups.js';
import { MAX_TAG_LENGTH } from '../shared/limits.js';
import { sortAlphabetically } from '../shared/categories.js';

const MAX_KEPT_TAGS = 1000;
const key = (t) => t.toLocaleLowerCase('de');
const keptFile = () => path.join(config.dataPath, 'tags.json');

// Missing or broken file = no kept tags; hand edits count at once
function readKeptTags() {
  try {
    const data = JSON.parse(fs.readFileSync(keptFile(), 'utf8'));
    return tagsAsList(Array.isArray(data) ? data.filter((t) => typeof t === 'string') : []);
  } catch {
    return [];
  }
}

function writeKeptTags(list) {
  const tmp = `${keptFile()}.tmp`;
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(
    tmp,
    `${JSON.stringify(
      sortAlphabetically(tagsAsList(list), (t) => t),
      null,
      2,
    )}\n`,
    'utf8',
  );
  fs.renameSync(tmp, keptFile());
}

/** Tags of the entries plus the kept ones without entries (count 0). */
export function allTags() {
  const used = getAllTags();
  const unused = readKeptTags()
    .filter((t) => !used.some((u) => key(u.tag) === key(t)))
    .map((tag) => ({ tag, count: 0, only: 0 }));
  return sortAlphabetically([...used, ...unused], (t) => t.tag);
}

// One change at a time – each one touches many files
let queue = Promise.resolve();
function serialized(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export const listTagGroups = () => groupTags(allTags());

// Replaces the kept tags with these keys by `to` (null = removes them)
function updateKeptTags(keys, to) {
  const kept = readKeptTags();
  if (!kept.some((t) => keys.has(key(t)))) return;
  writeKeptTags([...kept.filter((t) => !keys.has(key(t))), ...(to ? [to] : [])]);
}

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
  const found = typeof name === 'string' && allTags().find((t) => key(t.tag) === key(name));
  if (!found) throw new UserError('Diesen Tag gibt es nicht (mehr).', 404);
  return found;
}

export const createTag = (raw = {}) =>
  serialized(async () => {
    const name = cleanTag(raw.name);
    const tags = allTags();
    const existing = tags.find((t) => key(t.tag) === key(name));
    if (existing) throw new UserError(`Den Tag „${existing.tag}“ gibt es schon.`, 409);
    if (raw.group !== undefined) checkGroup(raw.group);
    const kept = readKeptTags();
    if (kept.length >= MAX_KEPT_TAGS) throw new UserError(`Höchstens ${MAX_KEPT_TAGS} Tags ohne Einträge.`);
    writeKeptTags([...kept, name]);
    if (raw.group) setTagGroup(name, raw.group);
    return listTagGroups();
  });

/** A name that another tag already has merges both; all spellings become the new name. */
export const renameTag = (oldName, raw = {}) =>
  serialized(async () => {
    const current = findTag(oldName);
    const name = raw.name === undefined ? current.tag : cleanTag(raw.name);
    if (raw.group !== undefined) checkGroup(raw.group);
    const keys = new Set([key(current.tag), key(name)]);
    await rewriteEntries((entry) =>
      entry.tags.some((t) => keys.has(key(t)))
        ? { ...entry, tags: tagsAsList(entry.tags.map((t) => (keys.has(key(t)) ? name : t))) }
        : null,
    );
    updateKeptTags(keys, name);
    renameInGroups(current.tag, name);
    if (raw.group !== undefined) setTagGroup(name, raw.group);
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
    updateKeptTags(new Set([key(current.tag)]), null);
    renameInGroups(current.tag, null);
    return listTagGroups();
  });

// Tag groups: same queue, as tag changes also write the groups file
export const createTagGroup = (raw) => serialized(async () => (createGroup(raw), listTagGroups()));
export const updateTagGroup = (name, raw) => serialized(async () => (updateGroup(name, raw), listTagGroups()));
export const deleteTagGroup = (name) => serialized(async () => (deleteGroup(name), listTagGroups()));
