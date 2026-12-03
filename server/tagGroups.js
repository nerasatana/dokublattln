// Parent groups for the tags, stored in data/tag-groups.yaml (editable by hand or on the tag page,
// created with the defaults if missing). Tags in no group appear under "Weitere Tags".

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { config } from './config.js';
import { UserError } from './errors.js';
import { MAX_TAG_GROUP_NAME_LENGTH, OTHER_TAG_GROUP, TAG_GROUP_ICONS } from '../shared/tagGroups.js';

const TAG_GROUPS_FILE = path.join(config.dataPath, 'tag-groups.yaml');

const DEFAULT_GROUPS = [
  { name: 'Geräte & Wartung', icon: 'wrench', tags: ['Wartung', 'Anleitung', 'Störung', 'Küche', 'Drucker'] },
  { name: 'Hygiene & Reinigung', icon: 'shield', tags: ['Hände', 'Reinigung', 'Desinfektion'] },
  { name: 'Notfall & Kontakte', icon: 'users', tags: ['Notruf', 'Telefon', 'Erste Hilfe', 'Kontakt'] },
  { name: 'Organisation', icon: 'calendar', tags: ['Bestellung', 'Büro', 'Material', 'Tagesablauf'] },
  { name: 'Formulare & Vorlagen', icon: 'file', tags: ['Formular', 'Vorlage', 'Checkliste', 'Notiz'] },
];

const HEADER = `# Überkategorien für die Tags (Tag-Seite und Tag-Filter auf der Startseite).
# Jede Gruppe: name, icon (${TAG_GROUP_ICONS.join(', ')})
# und die Liste der Tags. Groß-/Kleinschreibung egal.
# Tags, die in keiner Gruppe stehen, erscheinen unter „${OTHER_TAG_GROUP}“.
# Änderungen wirken beim nächsten Öffnen der Seite – kein Neustart nötig.

`;

let cache = { mtimeMs: -1, groups: DEFAULT_GROUPS };

function ensureFile() {
  if (fs.existsSync(TAG_GROUPS_FILE)) return;
  fs.mkdirSync(path.dirname(TAG_GROUPS_FILE), { recursive: true });
  const doc = new YAML.Document(DEFAULT_GROUPS);
  for (const item of doc.contents.items) item.get('tags', true).flow = true;
  fs.writeFileSync(TAG_GROUPS_FILE, HEADER + doc.toString({ lineWidth: 110 }), 'utf8');
}

// Re-read when the file changes; a broken file falls back to the last good version.
function readGroups() {
  try {
    ensureFile();
    const { mtimeMs } = fs.statSync(TAG_GROUPS_FILE);
    if (mtimeMs === cache.mtimeMs) return cache.groups;
    const parsed = YAML.parse(fs.readFileSync(TAG_GROUPS_FILE, 'utf8'));
    const groups = (Array.isArray(parsed) ? parsed : [])
      .filter((g) => g && typeof g === 'object' && g.name)
      .map((g) => ({
        name: String(g.name).trim(),
        icon: g.icon ? String(g.icon).trim() : 'tag',
        tags: (Array.isArray(g.tags) ? g.tags : String(g.tags ?? '').split(','))
          .map((t) => String(t).trim())
          .filter(Boolean),
      }));
    cache = { mtimeMs, groups };
  } catch (err) {
    console.warn(`tag-groups.yaml could not be read (${err.message}) – using the last good version.`);
  }
  return cache.groups;
}

const norm = (t) => t.toLocaleLowerCase('de');

// Changes the file as a YAML document, so comments and the order stay. change() returns false = no change.
function editFile(change) {
  ensureFile();
  const doc = YAML.parseDocument(fs.readFileSync(TAG_GROUPS_FILE, 'utf8'));
  if (doc.errors.length)
    throw new UserError('Die Datei tag-groups.yaml ist fehlerhaft und kann nicht geändert werden.');
  if (!YAML.isSeq(doc.contents)) doc.contents = doc.createNode([]);
  const groups = doc.contents.items.filter((g) => YAML.isMap(g) && g.get('name'));
  if (change(doc, groups) === false) return;
  fs.writeFileSync(TAG_GROUPS_FILE, doc.toString({ lineWidth: 110 }), 'utf8');
  cache.mtimeMs = -1;
}

// Tag list of a group as a YAML sequence; a hand-written "a, b" string is converted
function tagsOf(doc, group) {
  let tags = group.get('tags', true);
  if (!YAML.isSeq(tags)) {
    const list = String(group.get('tags') ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    tags = doc.createNode(list);
    tags.flow = true;
    group.set('tags', tags);
  }
  return tags;
}

const scalarText = (item) => (YAML.isScalar(item) ? String(item.value) : '');

/** Renames a tag in the groups file (to = null removes it). */
export function renameInGroups(from, to) {
  try {
    editFile((doc, groups) => {
      const keys = new Set([norm(from), ...(to ? [norm(to)] : [])]);
      let placed = !to;
      let changed = false;
      for (const group of groups) {
        const tags = group.get('tags', true);
        if (!YAML.isSeq(tags)) continue;
        // The first match becomes the new name, further ones (merged tags) are dropped
        tags.items = tags.items.filter((item) => {
          if (!keys.has(norm(scalarText(item)))) return true;
          changed = true;
          if (placed) return false;
          item.value = to;
          placed = true;
          return true;
        });
      }
      return changed;
    });
  } catch (err) {
    console.warn(`tag-groups.yaml could not be updated (${err.message}).`);
  }
}

/** Moves a tag into a group (group = '' → no group, i.e. "Weitere Tags"). */
export function setTagGroup(tag, groupName) {
  editFile((doc, groups) => {
    const target = groupName ? findGroup(groups, groupName) : null;
    for (const group of groups) {
      const tags = group.get('tags', true);
      if (YAML.isSeq(tags)) tags.items = tags.items.filter((item) => norm(scalarText(item)) !== norm(tag));
    }
    if (target) tagsOf(doc, target).add(doc.createNode(tag));
  });
}

/** Throws unless the group exists ('' = no group is fine). */
export function checkGroup(name) {
  if (name !== '' && (typeof name !== 'string' || !readGroups().some((g) => g.name === name))) {
    throw new UserError('Diese Tag-Gruppe gibt es nicht (mehr).', 404);
  }
}

function findGroup(groups, name) {
  const found = groups.find((g) => String(g.get('name')).trim() === name);
  if (!found) throw new UserError('Diese Tag-Gruppe gibt es nicht (mehr).', 404);
  return found;
}

function cleanGroup(raw, groups, current = null) {
  if (raw.name != null && typeof raw.name !== 'string') throw new UserError('Der Name hat ein ungültiges Format.');
  const name = (raw.name ?? (current ? String(current.get('name')) : ''))
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!name) throw new UserError('Bitte einen Namen für die Gruppe eingeben.');
  if (name.length > MAX_TAG_GROUP_NAME_LENGTH) {
    throw new UserError(`Der Name ist zu lang (maximal ${MAX_TAG_GROUP_NAME_LENGTH} Zeichen).`);
  }
  if (norm(name) === norm(OTHER_TAG_GROUP))
    throw new UserError(`„${OTHER_TAG_GROUP}“ ist für Tags ohne Gruppe reserviert.`);
  const other = groups.find((g) => g !== current && norm(String(g.get('name')).trim()) === norm(name));
  if (other) throw new UserError(`Die Gruppe „${String(other.get('name')).trim()}“ gibt es schon.`, 409);
  const icon = raw.icon ?? (current ? String(current.get('icon') ?? 'tag') : 'tag');
  if (!TAG_GROUP_ICONS.includes(icon)) throw new UserError('Bitte ein Symbol aus der Auswahl wählen.');
  return { name, icon };
}

export function createGroup(raw = {}) {
  editFile((doc, groups) => {
    const { name, icon } = cleanGroup(raw, groups);
    const group = doc.createNode({ name, icon, tags: [] });
    group.get('tags', true).flow = true;
    doc.contents.add(group);
  });
}

export function updateGroup(oldName, raw = {}) {
  editFile((doc, groups) => {
    const current = findGroup(groups, oldName);
    const { name, icon } = cleanGroup(raw, groups, current);
    current.set('name', name);
    current.set('icon', icon);
  });
}

/** Its tags then appear under "Weitere Tags"; the tags and entries themselves stay. */
export function deleteGroup(name) {
  editFile((doc, groups) => {
    const current = findGroup(groups, name);
    doc.contents.items = doc.contents.items.filter((g) => g !== current);
  });
}

// Every group from the file, also empty ones; A tag listed twice counts for its first group.
export function groupTags(allTags) {
  const byNorm = new Map(allTags.map((t) => [norm(t.tag), t]));
  const placed = new Set();
  const result = [];
  for (const g of readGroups()) {
    const tags = [];
    for (const name of g.tags) {
      const key = norm(name);
      const found = byNorm.get(key);
      if (!found || placed.has(key)) continue;
      placed.add(key);
      tags.push(found);
    }
    result.push({ name: g.name, icon: g.icon, tags: sortTags(tags) });
  }
  const rest = allTags.filter((t) => !placed.has(norm(t.tag)));
  if (rest.length) result.push({ name: OTHER_TAG_GROUP, icon: 'tag', tags: sortTags(rest), isOther: true });
  return result;
}

const sortTags = (tags) => [...tags].sort((a, b) => a.tag.localeCompare(b.tag, 'de'));
