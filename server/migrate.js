// One-time upgrade of data written by version 0.1, which used German folder names, Markdown keys
// and headings. The legacy names below are data, not code, and must stay as they are.

import fs from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import { config, projectRoot } from './config.js';
import { entryToMarkdown, markdownToEntry, splitFrontMatter, HEADING_DESCRIPTION, HEADING_TEXT } from './markdown.js';

const LEGACY_DATA_DIR = 'daten';
const LEGACY_DIRS = {
  eingang: 'inbox',
  originale: 'photos',
  eintraege: 'entries',
  anhaenge: 'attachments',
  papierkorb: 'trash',
};
const LEGACY_KEYS = {
  titel: 'title',
  kategorie: 'category',
  erstellt: 'created',
  geaendert: 'updated',
  foto: 'photo',
  anhaenge: 'attachments',
  kontrolle: 'review',
  kontrolliert: 'lastReviewed',
};
const LEGACY_HEADINGS = { '## Beschreibung': HEADING_DESCRIPTION, '## Erkannter Text': HEADING_TEXT };
const INDEX_FILES = ['index.db', 'index.db-wal', 'index.db-shm'];

const exists = (p) =>
  fs.access(p).then(
    () => true,
    () => false,
  );

/** Runs before anything else touches the data folder. Returns log lines (empty if nothing to do). */
export async function migrateData() {
  const log = [];

  // Old default data folder → new one (its index is dropped; it is rebuilt on start anyway)
  const legacyRoot = path.join(projectRoot, LEGACY_DATA_DIR);
  if (config.usesDefaultDataPath && (await exists(legacyRoot))) {
    await fs.mkdir(config.dataPath, { recursive: true });
    for (const name of INDEX_FILES) await fs.rm(path.join(legacyRoot, name), { force: true });
    log.push(...(await moveDir(legacyRoot, config.dataPath)));
  }
  if (!(await exists(config.dataPath))) return log;

  for (const [oldName, newName] of Object.entries(LEGACY_DIRS)) {
    const from = path.join(config.dataPath, oldName);
    if (await exists(from)) log.push(...(await moveDir(from, path.join(config.dataPath, newName))));
  }

  let converted = 0;
  for (const dir of [config.dirs.entries, config.dirs.trash]) {
    if (!(await exists(dir))) continue;
    for (const name of await fs.readdir(dir)) {
      if (!name.endsWith('.md')) continue;
      try {
        if (await convertFile(path.join(dir, name))) converted++;
      } catch (err) {
        log.push(`${name}: not converted (${err.message})`);
      }
    }
  }
  if (converted) log.push(`converted ${converted} Markdown file(s) to the new format`);

  // The old index used German table names – drop it; it is rebuilt on start anyway.
  if (log.length) {
    for (const name of INDEX_FILES) await fs.rm(path.join(config.dataPath, name), { force: true });
  }
  return log;
}

/** Moves a folder into another one, merging and never overwriting existing files. */
async function moveDir(from, to) {
  const rel = (p) => path.relative(projectRoot, p) || '.';
  if (!(await exists(to))) {
    await fs.rename(from, to);
    return [`moved ${rel(from)} to ${rel(to)}`];
  }
  const log = [];
  for (const name of await fs.readdir(from)) {
    const source = path.join(from, name);
    const target = path.join(to, name);
    if ((await fs.stat(source)).isDirectory() && (await exists(target))) {
      log.push(...(await moveDir(source, target)));
    } else if (await exists(target)) {
      log.push(`kept ${rel(source)}, because ${rel(target)} already exists`);
    } else {
      await fs.rename(source, target);
    }
  }
  if ((await fs.readdir(from)).length === 0) {
    await fs.rmdir(from);
    log.push(`moved ${rel(from)} to ${rel(to)}`);
  }
  return log;
}

/** Converts one legacy file in place; keeps its timestamps (the trash shows mtime as deletion time). */
async function convertFile(file) {
  const content = await fs.readFile(file, 'utf8');
  const { meta, body } = splitFrontMatter(content);
  const lines = body.split('\n');
  const legacy = Object.keys(meta).some((k) => k in LEGACY_KEYS) || lines.some((l) => l.trim() in LEGACY_HEADINGS);
  if (!legacy) return false;

  const newMeta = {};
  for (const [key, value] of Object.entries(meta)) newMeta[LEGACY_KEYS[key] ?? key] = value;
  if (Array.isArray(newMeta.attachments)) {
    newMeta.attachments = newMeta.attachments.map((a) => (a && 'datei' in a ? { file: a.datei, name: a.name } : a));
  }
  const review = newMeta.review;
  if (review && typeof review === 'object' && ('markiert' in review || 'hinweis' in review)) {
    newMeta.review = { flaggedAt: review.markiert, note: review.hinweis };
  }
  const newBody = lines.map((l) => LEGACY_HEADINGS[l.trim()] ?? l).join('\n');
  const upgraded = `---\n${YAML.stringify(newMeta)}---\n${newBody}`;

  const stat = await fs.stat(file);
  await fs.writeFile(`${file}.tmp`, entryToMarkdown(markdownToEntry(upgraded)), 'utf8');
  await fs.rename(`${file}.tmp`, file);
  await fs.utimes(file, stat.atime, stat.mtime);
  return true;
}
