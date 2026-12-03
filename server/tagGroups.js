// Parent groups for the tag filter, stored in data/tag-groups.yaml (editable by hand, created
// with the defaults if missing). Tags in no group appear under "Weitere Tags".

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { config } from './config.js';

const TAG_GROUPS_FILE = path.join(config.dataPath, 'tag-groups.yaml');
const OTHER_GROUP = 'Weitere Tags';

const DEFAULT_GROUPS = [
  { name: 'Geräte & Wartung', icon: 'wrench', tags: ['Wartung', 'Anleitung', 'Störung', 'Küche', 'Drucker'] },
  { name: 'Hygiene & Reinigung', icon: 'shield', tags: ['Hände', 'Reinigung', 'Desinfektion'] },
  { name: 'Notfall & Kontakte', icon: 'users', tags: ['Notruf', 'Telefon', 'Erste Hilfe', 'Kontakt'] },
  { name: 'Organisation', icon: 'calendar', tags: ['Bestellung', 'Büro', 'Material', 'Tagesablauf'] },
  { name: 'Formulare & Vorlagen', icon: 'file', tags: ['Formular', 'Vorlage', 'Checkliste', 'Notiz'] },
];

const HEADER = `# Überkategorien für den Tag-Filter auf der Startseite.
# Jede Gruppe: name, icon (receipt, flask, syringe, pill, stethoscope, building, file, wrench,
# calendar, users, shield, tag) und die Liste der Tags. Groß-/Kleinschreibung egal.
# Tags, die in keiner Gruppe stehen, erscheinen unter „${OTHER_GROUP}“.
# Änderungen wirken beim nächsten Öffnen der Startseite – kein Neustart nötig.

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

/** Renames a tag in the groups file (to = null removes it); comments and order stay. */
export function renameInGroups(from, to) {
  try {
    ensureFile();
    const doc = YAML.parseDocument(fs.readFileSync(TAG_GROUPS_FILE, 'utf8'));
    if (!YAML.isSeq(doc.contents)) return;
    const keys = new Set([norm(from), ...(to ? [norm(to)] : [])]);
    let placed = !to;
    let changed = false;
    for (const group of doc.contents.items) {
      const tags = YAML.isMap(group) ? group.get('tags', true) : null;
      if (!YAML.isSeq(tags)) continue;
      // The first match becomes the new name, further ones (merged tags) are dropped
      tags.items = tags.items.filter((item) => {
        if (!YAML.isScalar(item) || !keys.has(norm(String(item.value)))) return true;
        changed = true;
        if (placed) return false;
        item.value = to;
        placed = true;
        return true;
      });
    }
    if (changed) fs.writeFileSync(TAG_GROUPS_FILE, doc.toString({ lineWidth: 110 }), 'utf8');
  } catch (err) {
    console.warn(`tag-groups.yaml could not be updated (${err.message}).`);
  }
}

// Only the given tags; empty groups are left out. A tag listed twice counts for its first group.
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
    if (tags.length) result.push({ name: g.name, icon: g.icon, tags: sortTags(tags) });
  }
  const rest = allTags.filter((t) => !placed.has(norm(t.tag)));
  if (rest.length) result.push({ name: OTHER_GROUP, icon: 'tag', tags: sortTags(rest) });
  return result;
}

const sortTags = (tags) => [...tags].sort((a, b) => a.tag.localeCompare(b.tag, 'de'));
