# Dokublattln

Local web app for notes and documents (procedures, devices, notices, manuals):
store photos and PDFs, extract text via OCR, find everything with full-text search and export it as PDF.
Runs fully offline. Entries are Markdown files; SQLite is only used as a search index.

The UI is English (default) or German, switchable in the header; code and data format are English.

## Quick start

Requirement: **Node.js ≥ 22.13**. Nothing else (no Python, no Docker, no native build tools).

```bash
npm install
npm run seed     # optional: 5 sample entries
npm run dev      # → http://localhost:5173
```

| Script                       | Purpose                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`                | API (port 3001) + Vite (port 5173) with hot reload                                   |
| `npm run build`              | Build the frontend into `dist/`                                                      |
| `npm start`                  | Server only; serves `dist/` at http://127.0.0.1:3001                                 |
| `npm run reindex`            | Rebuild the search index from the Markdown files (also happens on every start)       |
| `npm run seed`               | Copy missing sample entries from `sample-data/` (not if you have own entries)        |
| `npm run import -- <folder>` | Import existing entries, e.g. from a backup, into the data folder                    |
| `npm run lint`               | Check the code with ESLint (`lint:fix` fixes what it can)                            |
| `npm run typecheck`          | Check the TypeScript types of server, browser and tests (`tsc -b`)                   |
| `npm run format`             | Format all files with Prettier (`format:check` only checks)                          |
| `npm test`                   | Run all tests (`test:watch`, `test:coverage`) – see [test/README.md](test/README.md) |

Code style, checked by `npm run format:check` and `npm run lint`:

- Single quotes everywhere, also in JSX attributes (Prettier `singleQuote`, `jsxSingleQuote`). Prettier only uses
  double quotes for a string that contains a single quote; JSON files (e.g. translations) keep them anyway.
- Arrow functions only (`const name = (…) => …`); ESLint reports `function`. Methods in classes and objects are fine.

## Stack

TypeScript (strict) · Node 22 · Express 5 · React 19 · React Router 7 · Vite.
SQLite via `node:sqlite` (FTS5) · OCR with `tesseract.js` (German language data as an npm package) ·
PDF text with `unpdf` · images with `sharp` · PDF export with `pdfkit` · Markdown with `marked` + DOMPurify.
The server runs its TypeScript directly with `tsx` (no build step); Vite compiles the browser code.

## Configuration

Precedence: environment variable → `doku.config.json` → default. Relative paths are resolved from the project folder.

| Variable       | `doku.config.json` | Default                                                             |
| -------------- | ------------------ | ------------------------------------------------------------------- |
| `DOKU_DATA`    | `dataPath`         | `./data`                                                            |
| `DOKU_PORT`    | `port`             | `3001`                                                              |
| `DOKU_OCR_MIN` | `ocrMinConfidence` | `50` (OCR confidence 0–100; below it the text counts as unreadable) |

Template: `doku.config.example.json`. The server only listens on `127.0.0.1`.

## Data

The repository contains no real data: `data/`, backups, PDF exports and `doku.config.json`
are listed in `.gitignore`. To use your own data:

- **Without copying:** point `dataPath` in `doku.config.json` to the existing folder.
- **Copy:** `npm run import -- "D:/Backup/data"`. Never overwrites existing files;
  an included `tag-groups.yaml` or `categories.json` replaces the current one (kept as `.bak`). Restart afterwards.

```
data/
  entries/          one entry = one Markdown file (source of truth)
  photos/           original photos
  attachments/      PDF attachments (+ extracted text as .txt, regenerated when needed)
  trash/            trash
  inbox/            uploads without an entry, deleted after 24 h
  cache/pdf-photos/ downscaled photos for the PDF exports (safe to delete)
  index.db          search index (safe to delete, rebuilt on start)
  tag-groups.yaml   parent groups for the tag filter (created on first start)
  categories.json   categories with icon and colour (created on first start)
```

### An entry as a file

`data/entries/<id>.md`, editable by hand. The index picks up changes on the next start
or via `npm run reindex`; invalid files are skipped and logged.

```markdown
---
id: 20261121-143005-k7p2
title: Kaffeemaschine – Bedienung & Störungen
category: Gerät
tags: [Küche, Wartung]
created: 2026-11-21T13:30:05.000Z
updated: 2026-11-21T13:30:05.000Z
photos: # optional; order = display order, the first one is the cover image
  - 20261121-143005-k7p2.jpg
attachments: # optional; file = name on disk, name = original file name
  - file: 20261121-143005-k7p2-q81mzt.pdf
    name: Bedienungsanleitung.pdf
links: # optional, label optional
  - url: https://www.example.com/service
    label: Service page
review: # only while flagged "Zu kontrollieren" (to be reviewed)
  flaggedAt: 2026-11-22T08:00:00.000Z
  note: Wartungsintervall noch aktuell?
lastReviewed: 2026-10-01T09:15:00.000Z
---

## Description

Steht in der Küche.

## Text

Markdown (GFM, line breaks are preserved), e.g. tables and lists.
```

- Categories are managed on the page "Kategorien" and stored in `<data>/categories.json` (name, icon, colour, one
  default). Missing file = the starting set `Ablauf`, `Gerät`, `Hygiene`, `Kontakt`, `Notfall`, `Sonstiges`
  (`shared/categories.ts`). They are data, so they keep their German names in every UI language. Renaming or deleting one rewrites the Markdown files
  of the affected entries (also in the trash); the default category can only be renamed. An entry with an unknown
  category is filed under the default one.
- Required when saving through the app: title, category, at least one tag, description.
- File names are assigned by the server: first photo = `<id>.<ext>`, further ones `<id>-<6 chars>.<ext>`.
- Limits (`shared/limits.ts`): 20 photos of up to 15 MB, 10 PDFs of up to 50 MB, 20 links per entry.
- Deleting moves the file, photos and PDFs to `trash/`. Permanent deletion only happens there, after confirmation.

## Project structure

```
server/
  index.ts        startup: create folders, build index, Express
  config.ts       paths, port, OCR threshold (no side effects, also used by vite.config.ts)
  migrate.ts      normalises folder and field names in the data folder on start
  routes.ts       API routes, error handling
  categoryStore.ts read/write categories.json
  categories.ts   add, rename and delete categories (moves the entries)
  entries.ts      create/read/update/delete entries, trash
  entrySchemas.ts checks of entry requests (zod), answered with error codes
  markdown.ts     entry ↔ Markdown file
  db.ts           SQLite index and search
  reindex.ts      rebuild the index from the files
  inbox.ts        accept uploads (check type, assign names)
  ocr.ts          text recognition (tesseract.js worker)
  pdf.ts          text from PDF attachments
  exportPdf.ts    all entries as one PDF (table of contents, bookmarks, page numbers)
  markdownPdf.ts  render Markdown in the PDF export
  pdfPhotos.ts    downscaled photos for the PDF exports (sharp, cache)
  tagGroups.ts    parent groups for the tag filter
  stopwords.ts    filler words for "similar entries"
shared/           used by server and browser: API types (types.ts), categories, limits, link rules, Markdown settings,
                  imported as `#shared/…`
  i18n/           UI and PDF texts per language (en.json, de.json) and the list of languages
client/src/
  pages/          Home (search), NewChoice, NewEntry, Detail, Edit, Trash, Export, Categories
  components/     form, photos, links, result card, dialogs …
  i18n.ts         i18next setup: start language, language switch, <html lang>
  api.ts          fetch wrapper (GET with retry); turns the server's error codes into text
  prepareImage.ts rotate, downscale and greyscale photos in the browser for OCR
  tokens.css      design tokens: all colours, shadows, radii (light/dark)
  styles.css      global styles, layout, page and component classes
  muiTheme.ts     look of the MUI components; palette derived from tokens.css
scripts/          seed.ts, import.ts
sample-data/      sample entries
```

### Styling rules

| What                                                    | Where                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------ |
| Colours, shadows, radii, font sizes (light and dark)    | `tokens.css` only – everywhere else `var(--…)`                           |
| Global styles, layout, classes for pages and components | `styles.css`                                                             |
| Look of MUI components everywhere (Button, Dialog, …)   | `muiTheme.ts` (`components`), values as `var(--…)`                       |
| Styles of one component that depend on its props/state  | `sx` in that component, values as `var(--…)`; long or page-level → class |

- Scales instead of single values:
  - radii `--radius-tiny` (marks, code) · `-small` (buttons, fields) · `--radius` (cards) · `-large` (panels, dialogs) · `-pill`
  - font sizes `--font-2xs` … `--font-2xl`, plus `--font-body` (reading text), `--font-h1`, `--font-display`, `--font-hero`
  - allowed besides the tokens: `0`, `50%` (circles), `inherit`, `1rem` and `em` (relative to the surrounding text)
- The MUI palette and `shape.borderRadius` are read from `tokens.css` (`designTokens.ts`), so a value is changed in one place.
- Print styles (`@media print`) may use fixed colours and sizes – paper is always white.
- `test/client/design-tokens.test.ts` fails if a colour, radius or font size is written as a fixed value outside `tokens.css`.

### Languages

- Every UI text is a message key in `shared/i18n/<code>.json`, read with `t('…')` from `react-i18next`
  (outside components: `i18n.t`). Plurals use `_one` / `_other` with `{ count }`.
- Start language: the last choice (localStorage `doku-language`), else the browser language, else English.
  Texts missing in a language fall back to English.
- Dates and numbers follow the language (`currentLocale()` in `i18n.ts`), and so do the MUI texts (`muiTexts` in
  `muiTheme.ts`) and the full PDF export (the client sends `?language=`).
- New language: copy `en.json` to `<code>.json`, translate it and add one line to `LANGUAGES` in
  `shared/i18n/index.ts`.
- `test/server/i18n.test.ts` fails if a key used in the code is missing in `en.json` or if the languages differ in
  keys or placeholders.
- Error messages of the server are translated too: the server sends a code (see API), the client shows the text from
  `serverErrors` in the message file.
- Not translated: the OCR language and data such as category and tag names.

## API

Errors are always returned as `{ "error": { "code": "<code>", "params": { … } } }`, e.g.
`{ "error": { "code": "category.exists", "params": { "name": "Gerät" } } }`. The codes are the keys under
`serverErrors` in `shared/i18n/en.json` (type `ErrorCode` in `shared/errors.ts`); `params.field` names a form field
(`fieldNames`). `test/server/i18n.test.ts` fails if the server uses a code without a text.

| Method             | Path                                                  | Purpose                                                                                                                                                                |
| ------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST               | `/api/analyze`                                        | Upload a photo and run OCR (`?ocr=no`: upload only)                                                                                                                    |
| POST               | `/api/attachments`                                    | Upload a PDF, extract its text                                                                                                                                         |
| GET                | `/api/attachments/:file`                              | Serve a PDF                                                                                                                                                            |
| GET                | `/api/entries?page=1&pageSize=12&sort=newest\|oldest` | Entries, paginated                                                                                                                                                     |
| POST               | `/api/entries`                                        | Create an entry                                                                                                                                                        |
| GET / PUT / DELETE | `/api/entries/:id`                                    | Read / update / move to trash. `photos`, `attachments` = target list: `{ file }` keep, `{ inboxId }` new. Optional `version` (from GET): 409 if the file changed since |
| GET                | `/api/entries/:id/neighbors?sort=…`                   | Previous / next entry                                                                                                                                                  |
| PUT                | `/api/entries/:id/tasks/:index`                       | Tick / untick checkbox no. `index` in the text field (`{ checked }`)                                                                                                   |
| PUT                | `/api/entries/:id/links`                              | Replace links (`{ links: [{ url, label }] }`)                                                                                                                          |
| PUT / DELETE       | `/api/entries/:id/review`                             | Flag for review (`{ note }`) / remove the flag                                                                                                                         |
| POST               | `/api/entries/:id/review/done`                        | Review done (sets `lastReviewed`)                                                                                                                                      |
| GET                | `/api/review-count`                                   | Number of flagged entries                                                                                                                                              |
| GET                | `/api/search?q=&category=&tag=&tag=&review=1`         | Full-text search, all parameters optional; misspelled words are corrected (`corrected`)                                                                                |
| POST               | `/api/similar`                                        | Similar entries for `{ title, tags, text }`                                                                                                                            |
| GET / POST         | `/api/tags`                                           | Tags with `count` and `only` (entries without another tag) / add a tag without entries (`{ name, group }`)                                                             |
| PUT / DELETE       | `/api/tags/:tag`                                      | Rename or move to a group (`{ name, group }`) in all entries / remove from all entries (`{ replaceWith }` for entries left without a tag)                              |
| GET / POST         | `/api/tag-groups`                                     | Parent groups with their tags / add a group (`{ name, icon }`)                                                                                                         |
| PUT / DELETE       | `/api/tag-groups/:name`                               | Change name or icon / delete (`{ deleteTags, replaceWith }`; without `deleteTags` the tags move to "Weitere Tags")                                                     |
| GET                | `/api/tag-groups/:name/impact`                        | What deleting the group with its tags would change                                                                                                                     |
| GET / POST         | `/api/categories`                                     | Categories (`name`, `icon`, `tone`, `isDefault`, `count`) / add one (`{ name, icon, tone }`)                                                                           |
| PUT / DELETE       | `/api/categories/:name`                               | Change name, icon or colour (renames it in all entries) / delete (`?moveTo=` target if entries use it)                                                                 |
| POST               | `/api/reindex`                                        | Rebuild the index while the server runs – not used by the app, meant for own scripts                                                                                   |
| GET                | `/api/photos/:file` · `/api/photos/:file/print`       | Original photo · downscaled print version                                                                                                                              |
| GET / DELETE       | `/api/trash`                                          | List trash / empty it permanently                                                                                                                                      |
| GET / DELETE       | `/api/trash/:id`                                      | Read a deleted entry / delete it permanently                                                                                                                           |
| POST               | `/api/trash/:id/restore`                              | Restore                                                                                                                                                                |
| GET / DELETE       | `/api/trash/file/:file`                               | Serve / permanently delete a single removed photo or PDF                                                                                                               |
| GET                | `/api/export/info`                                    | Size of the full PDF (entries, pages, estimated size), `?language=` as for the PDF                                                                                     |
| POST               | `/api/export`                                         | Create the full PDF in the background (`?language=en\|de`, default English)                                                                                            |
| GET / DELETE       | `/api/export/:id`                                     | Progress / cancel                                                                                                                                                      |
| GET                | `/api/export/:id/file`                                | Download the finished PDF                                                                                                                                              |

## How it works

**Search**: SQLite FTS5 (`unicode61 remove_diacritics 2`):

- Every word is a prefix ("steril" → "Sterilisator"); all words must match. Case and accents are ignored.
- In the title, words also match inside other words ("material" → "Büromaterial"); such hits are ranked first.
- Weighting (bm25): title 10 › tags 5 › description 2 › text 1 = PDF text 1. At most 50 results.
- Filters: category, multiple tags (OR), "Zu kontrollieren" (to be reviewed). Search and filters are kept in the URL.
- Typos: if the search finds nothing, every word that occurs nowhere in the index is replaced by the closest known
  word (1 typo up to 7 letters, 2 from 8 on; also word beginnings) and the search runs again – the page says so.
- Snippets are HTML-escaped first, then wrapped in `<mark>`.

**Unsaved changes**: Leaving the entry form with changes asks first (in the app via a dialog, on reload or closing
the tab via the browser).

**OCR**: The browser sends the original plus a rotated, downscaled greyscale version to
`/api/analyze`; OCR runs on the greyscale version. If the confidence is below `ocrMinConfidence`,
the text field stays empty (printed text ≈ 90, handwriting ≈ 25).

**Similar entries**: While creating an entry, keywords from title, tags and text (without filler
words, simple stemming) are compared. A match requires a shared longer title word, or ≥ 2 shared
terms with at least one from title/tags.

**PDF export**

- Single entry: the browser's print dialog with print CSS and downscaled photos (`/print`).
- All entries: server-side with pdfkit, one export at a time, file kept in the system temp folder for 30 min.
  Photos max. 2000 px, JPEG quality 80 (≈ 1/7 of the original size), pre-computed in the background.
  Font Noto Sans; characters it lacks (arrows, ≥ …) are replaced (`printable()` in `exportPdf.ts`).

## Limitations

- Handwriting and scanned PDFs without a text layer are not recognised; password-protected PDFs are not searchable.
- Partial-word matching only in titles; no synonyms, no transliterations ("mueller" ≠ "Müller").
- No user management: anyone who can reach the server can do everything, hence `127.0.0.1` only.
  Requests with a foreign `Host` header (DNS rebinding) and changes (POST/PUT/DELETE) from other
  websites (foreign `Origin`) are rejected with 403.
- Concurrent editing of the same entry: the edit page notices when the entry was changed in the meantime
  (other tab, by hand in the file) and doesn't overwrite it. Scripts that send no `version` still overwrite.
- WebP photos cannot be embedded in the full PDF export.
