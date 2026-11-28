// Parent groups ("Überkategorien") for the tag filter on the start page.
// Stored as data/tag-groups.yaml so they can be edited by hand; created with the defaults below
// if missing. Tags that are in no group appear under "Weitere Tags".

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { config } from './config.js';

export const TAG_GROUPS_FILE = path.join(config.dataPath, 'tag-groups.yaml');
export const OTHER_GROUP = 'Weitere Tags';

// Neutral starting point; adapt data/tag-groups.yaml to your own tags.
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

/** Groups from the file (re-read when it changes). A broken file falls back to the last good version. */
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

/**
 * allTags: [{ tag, count }] → [{ name, icon, tags: [{ tag, count }] }].
 * Only tags that are actually used; empty groups are left out. A tag listed twice counts for its first group.
 */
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
