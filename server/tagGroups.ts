// Parent groups for the tags, stored in data/tag-groups.yaml (editable by hand or on the tag page,
// created with the defaults if missing). Tags in no group appear under "Weitere Tags".

import fs from 'node:fs';
import path from 'node:path';
import YAML, { type Document, type YAMLMap, type YAMLSeq } from 'yaml';
import { config } from './config.ts';
import { UserError, errorMessage } from './errors.ts';
import { MAX_TAG_GROUP_NAME_LENGTH, OTHER_TAG_GROUP, TAG_GROUP_ICONS } from '#shared/tagGroups.ts';
import type { TagGroup, TagInfo } from '#shared/types.ts';

interface GroupDefinition {
  name: string;
  icon: string;
  tags: string[];
}

type Raw = Record<string, unknown>;
type GroupNode = YAMLMap<unknown, unknown>;
const isRaw = (value: unknown): value is Raw => Boolean(value) && typeof value === 'object';

// Tag lists are written on one line: [a, b]
const flowStyle = (node: unknown) => {
  if (YAML.isSeq(node)) node.flow = true;
};

const TAG_GROUPS_FILE = path.join(config.dataPath, 'tag-groups.yaml');

const DEFAULT_GROUPS: GroupDefinition[] = [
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

let cache: { mtimeMs: number; groups: GroupDefinition[] } = { mtimeMs: -1, groups: DEFAULT_GROUPS };

const ensureFile = () => {
  if (fs.existsSync(TAG_GROUPS_FILE)) return;
  fs.mkdirSync(path.dirname(TAG_GROUPS_FILE), { recursive: true });
  const doc = new YAML.Document(DEFAULT_GROUPS);
  for (const item of (doc.contents as YAMLSeq<GroupNode>).items) flowStyle(item.get('tags', true));
  fs.writeFileSync(TAG_GROUPS_FILE, HEADER + doc.toString({ lineWidth: 110 }), 'utf8');
};

// Re-read when the file changes; a broken file falls back to the last good version.
const readGroups = (): GroupDefinition[] => {
  try {
    ensureFile();
    const { mtimeMs } = fs.statSync(TAG_GROUPS_FILE);
    if (mtimeMs === cache.mtimeMs) return cache.groups;
    const parsed: unknown = YAML.parse(fs.readFileSync(TAG_GROUPS_FILE, 'utf8'));
    const groups = (Array.isArray(parsed) ? parsed : [])
      .filter((g): g is Raw => isRaw(g) && Boolean(g.name))
      .map((g) => ({
        name: String(g.name).trim(),
        icon: g.icon ? String(g.icon).trim() : 'tag',
        tags: (Array.isArray(g.tags) ? g.tags : String(g.tags ?? '').split(','))
          .map((t: unknown) => String(t).trim())
          .filter(Boolean),
      }));
    cache = { mtimeMs, groups };
  } catch (err) {
    console.warn(`tag-groups.yaml could not be read (${errorMessage(err)}) – using the last good version.`);
  }
  return cache.groups;
};

const norm = (t: string) => t.toLocaleLowerCase('de');

// Changes the file as a YAML document, so comments and the order stay. change() returns false = no change.
const editFile = (change: (doc: Document, groups: GroupNode[]) => boolean | void) => {
  ensureFile();
  const doc = YAML.parseDocument(fs.readFileSync(TAG_GROUPS_FILE, 'utf8'));
  if (doc.errors.length)
    throw new UserError('Die Datei tag-groups.yaml ist fehlerhaft und kann nicht geändert werden.');
  if (!YAML.isSeq(doc.contents)) doc.contents = doc.createNode([]) as typeof doc.contents;
  const groups = (doc.contents as YAMLSeq).items.filter((g): g is GroupNode => YAML.isMap(g) && Boolean(g.get('name')));
  if (change(doc, groups) === false) return;
  fs.writeFileSync(TAG_GROUPS_FILE, doc.toString({ lineWidth: 110 }), 'utf8');
  cache.mtimeMs = -1;
};

// Tag list of a group as a YAML sequence; a hand-written "a, b" string is converted
const tagsOf = (doc: Document, group: GroupNode): YAMLSeq => {
  const tags = group.get('tags', true);
  if (!YAML.isSeq(tags)) {
    const list = String(group.get('tags') ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const seq = doc.createNode(list) as YAMLSeq;
    seq.flow = true;
    group.set('tags', seq);
    return seq;
  }
  return tags;
};

const scalarText = (item: unknown) => (YAML.isScalar(item) ? String(item.value) : '');

/** Renames a tag in the groups file (to = null removes it). */
export const renameInGroups = (from: string, to: string | null) => {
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
          if (YAML.isScalar(item)) item.value = to;
          placed = true;
          return true;
        });
      }
      return changed;
    });
  } catch (err) {
    console.warn(`tag-groups.yaml could not be updated (${errorMessage(err)}).`);
  }
};

/** Moves a tag into a group (group = '' → no group, i.e. "Weitere Tags"). */
export const setTagGroup = (tag: string, groupName: string) => {
  editFile((doc, groups) => {
    const target = groupName ? findGroup(groups, groupName) : null;
    for (const group of groups) {
      const tags = group.get('tags', true);
      if (YAML.isSeq(tags)) tags.items = tags.items.filter((item) => norm(scalarText(item)) !== norm(tag));
    }
    if (target) tagsOf(doc, target).add(doc.createNode(tag));
  });
};

/** Throws unless the group exists ('' = no group is fine). */
export const checkGroup = (name: unknown) => {
  if (name !== '' && (typeof name !== 'string' || !readGroups().some((g) => g.name === name))) {
    throw new UserError('Diese Tag-Gruppe gibt es nicht (mehr).', 404);
  }
};

const findGroup = (groups: GroupNode[], name: unknown): GroupNode => {
  const found = groups.find((g) => String(g.get('name')).trim() === name);
  if (!found) throw new UserError('Diese Tag-Gruppe gibt es nicht (mehr).', 404);
  return found;
};

const cleanGroup = (
  raw: Raw,
  groups: GroupNode[],
  current: GroupNode | null = null,
): { name: string; icon: string } => {
  if (raw.name != null && typeof raw.name !== 'string') throw new UserError('Der Name hat ein ungültiges Format.');
  const name = ((raw.name as string | undefined) ?? (current ? String(current.get('name')) : ''))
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
  if (typeof icon !== 'string' || !(TAG_GROUP_ICONS as readonly string[]).includes(icon))
    throw new UserError('Bitte ein Symbol aus der Auswahl wählen.');
  return { name, icon };
};

export const createGroup = (raw: Raw = {}) => {
  editFile((doc, groups) => {
    const { name, icon } = cleanGroup(raw, groups);
    const group = doc.createNode({ name, icon, tags: [] }) as GroupNode;
    flowStyle(group.get('tags', true));
    (doc.contents as YAMLSeq).add(group);
  });
};

export const updateGroup = (oldName: unknown, raw: Raw = {}) => {
  editFile((doc, groups) => {
    const current = findGroup(groups, oldName);
    const { name, icon } = cleanGroup(raw, groups, current);
    current.set('name', name);
    current.set('icon', icon);
  });
};

/** Its tags then appear under "Weitere Tags"; the tags and entries themselves stay. */
export const deleteGroup = (name: unknown) => {
  editFile((doc, groups) => {
    const current = findGroup(groups, name);
    const list = doc.contents as YAMLSeq;
    list.items = list.items.filter((g) => g !== current);
  });
};

// Every group from the file, also empty ones; A tag listed twice counts for its first group.
export const groupTags = (allTags: TagInfo[]): TagGroup[] => {
  const byNorm = new Map(allTags.map((t) => [norm(t.tag), t]));
  const placed = new Set<string>();
  const result: TagGroup[] = [];
  for (const g of readGroups()) {
    const tags: TagInfo[] = [];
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
};

const sortTags = (tags: TagInfo[]) => [...tags].sort((a, b) => a.tag.localeCompare(b.tag, 'de'));
