# Dokublattln

Lokale Web-App für Notizen und Dokumente (Abläufe, Geräte, Aushänge, Anleitungen):
Fotos und PDFs ablegen, Text per OCR erkennen, alles per Volltextsuche finden und als PDF exportieren.
Läuft komplett offline. Die Einträge sind Markdown-Dateien, SQLite dient nur als Suchindex.

Oberfläche auf Deutsch, Code und Datenformat auf Englisch.

## Schnellstart

Voraussetzung: **Node.js ≥ 22.13**. Sonst nichts (kein Python, kein Docker, keine nativen Build-Tools).

```bash
npm install
npm run seed     # optional: 4 Beispieleinträge
npm run dev      # → http://localhost:5173
```

| Script | Zweck |
|---|---|
| `npm run dev` | API (Port 3001) + Vite (Port 5173) mit Hot Reload |
| `npm run build` | Frontend nach `dist/` bauen |
| `npm start` | Nur der Server; liefert `dist/` unter http://127.0.0.1:3001 aus |
| `npm run reindex` | Suchindex aus den Markdown-Dateien neu aufbauen (passiert auch bei jedem Start) |
| `npm run seed` | Beispieleinträge aus `sample-data/` kopieren (nur in einen leeren Datenordner) |
| `npm run import -- <Ordner>` | Vorhandene Einträge, z. B. aus einer Sicherung, in den Datenordner übernehmen |

## Stack

Node 22 · Express 5 · React 19 · React Router 7 · Vite.
SQLite über `node:sqlite` (FTS5) · OCR mit `tesseract.js` (deutsche Sprachdaten als npm-Paket) ·
PDF-Text mit `unpdf` · Bilder mit `sharp` · PDF-Export mit `pdfkit` · Markdown mit `marked` + DOMPurify.

## Konfiguration

Reihenfolge: Umgebungsvariable → `doku.config.json` → Standard. Relative Pfade gelten ab dem Projektordner.

| Variable | `doku.config.json` | Standard |
|---|---|---|
| `DOKU_DATA` | `dataPath` | `./data` |
| `DOKU_PORT` | `port` | `3001` |
| `DOKU_OCR_MIN` | `ocrMinConfidence` | `50` (OCR-Sicherheit 0–100, darunter gilt Text als unlesbar) |

Vorlage: `doku.config.example.json`. Der Server lauscht nur auf `127.0.0.1`.

## Daten

Das Repository enthält keine echten Daten: `data/`, Sicherungen, PDF-Exporte und `doku.config.json`
stehen in der `.gitignore`. Eigene Daten einbinden:

- **Ohne Kopieren:** `dataPath` in `doku.config.json` auf den vorhandenen Ordner setzen.
- **Kopieren:** `npm run import -- "D:/Sicherung/data"`. Überschreibt nie vorhandene Dateien;
  eine mitgebrachte `tag-groups.yaml` ersetzt die aktuelle (Sicherung als `.bak`). Danach neu starten.

```
data/
  entries/          ein Eintrag = eine Markdown-Datei (Quelle der Wahrheit)
  photos/           Originalfotos
  attachments/      PDF-Anhänge (+ ausgelesener Text als .txt, wird bei Bedarf neu erzeugt)
  trash/            Papierkorb
  inbox/            Uploads ohne Eintrag, nach 24 h gelöscht
  cache/pdf-photos/ verkleinerte Fotos für die PDF-Exporte (löschbar)
  index.db          Suchindex (löschbar, wird neu aufgebaut)
  tag-groups.yaml   Überkategorien für den Tag-Filter (wird beim ersten Start angelegt)
```

### Eintrag als Datei

`data/entries/<id>.md`, von Hand bearbeitbar. Änderungen übernimmt der Index beim nächsten Start
oder per `npm run reindex`; fehlerhafte Dateien werden übersprungen und geloggt.

```markdown
---
id: 20261121-143005-k7p2
title: Kaffeemaschine – Bedienung & Störungen
category: Gerät
tags: [ Küche, Wartung ]
created: 2026-11-21T13:30:05.000Z
updated: 2026-11-21T13:30:05.000Z
photos:                       # optional, Reihenfolge = Anzeige, das erste ist das Titelbild
  - 20261121-143005-k7p2.jpg
attachments:                  # optional; file = Name auf der Platte, name = Originalname
  - file: 20261121-143005-k7p2-q81mzt.pdf
    name: Bedienungsanleitung.pdf
links:                        # optional, label optional
  - url: https://www.beispiel.at/service
    label: Service-Seite
review:                       # nur solange „Zu kontrollieren“ markiert
  flaggedAt: 2026-11-22T08:00:00.000Z
  note: Wartungsintervall noch aktuell?
lastReviewed: 2026-10-01T09:15:00.000Z
---

## Description

Steht in der Küche.

## Text

Markdown (GFM, Zeilenumbrüche bleiben erhalten), z. B. Tabellen und Listen.
```

- Kategorien: `Ablauf`, `Gerät`, `Hygiene`, `Kontakt`, `Notfall`, `Sonstiges` (`shared/categories.js`).
- Pflicht beim Speichern über die App: Titel, Kategorie, mindestens ein Tag, Beschreibung.
- Dateinamen vergibt der Server: erstes Foto = `<id>.<ext>`, weitere `<id>-<6 Zeichen>.<ext>`.
- Grenzen (`shared/limits.js`): 20 Fotos à 15 MB, 10 PDFs à 50 MB, 20 Links pro Eintrag.
- Löschen verschiebt Datei, Fotos und PDFs nach `trash/`. Endgültig gelöscht wird nur dort, nach Rückfrage.

## Projektstruktur

```
server/
  index.js        Start: Ordner anlegen, Index aufbauen, Express
  config.js       Pfade, Port, OCR-Schwelle (ohne Seiteneffekte, auch von vite.config.js genutzt)
  migrate.js      vereinheitlicht Ordner- und Feldnamen im Datenordner beim Start
  routes.js       API-Routen, Fehlerbehandlung
  entries.js      Einträge anlegen/lesen/ändern/löschen, Validierung, Papierkorb
  markdown.js     Eintrag ↔ Markdown-Datei
  db.js           SQLite-Index und Suche
  reindex.js      Index aus den Dateien neu aufbauen
  inbox.js        Uploads entgegennehmen (Typ prüfen, Namen vergeben)
  ocr.js          Texterkennung (tesseract.js-Worker)
  pdf.js          Text aus PDF-Anhängen
  exportPdf.js    alle Einträge als ein PDF (Inhaltsverzeichnis, Lesezeichen, Seitenzahlen)
  markdownPdf.js  Markdown im PDF-Export setzen
  pdfPhotos.js    verkleinerte Fotos für die PDF-Exporte (sharp, Cache)
  tagGroups.js    Überkategorien für den Tag-Filter
  stopwords.js    Füllwörter für „ähnliche Einträge“
shared/           von Server und Browser genutzt: Kategorien, Grenzen, Link-Regeln, Markdown-Einstellungen
client/src/
  pages/          Home (Suche), NewChoice, NewEntry, Detail, Edit, Trash, Export
  components/     Formular, Fotos, Links, Ergebniskarte, Dialoge …
  api.js          fetch-Hülle mit deutschen Fehlermeldungen (GET mit Wiederholung)
  prepareImage.js Foto im Browser drehen, verkleinern, in Graustufen für die OCR
  styles.css      gesamtes Design, Farben als CSS-Variablen (hell/dunkel)
scripts/          seed.js, import.js
sample-data/      Beispieleinträge
```

## API

Alle Fehler kommen als `{ "error": "<deutsche Meldung>" }`.

| Methode | Pfad | Zweck |
|---|---|---|
| POST | `/api/analyze` | Foto hochladen und erkennen (`?ocr=no`: nur hochladen) |
| POST | `/api/attachments` | PDF hochladen, Text auslesen |
| GET | `/api/attachments/:file` | PDF ausliefern |
| GET | `/api/entries?page=1&pageSize=12&sort=newest\|oldest` | Einträge seitenweise (`?latest=10`: die neuesten) |
| POST | `/api/entries` | Eintrag anlegen |
| GET / PUT / DELETE | `/api/entries/:id` | lesen / ändern / in den Papierkorb. `photos`, `attachments` = Zielliste: `{ file }` behalten, `{ inboxId }` neu |
| GET | `/api/entries/:id/neighbors?sort=…` | vorheriger / nächster Eintrag |
| PUT | `/api/entries/:id/links` | Links ersetzen (`{ links: [{ url, label }] }`) |
| PUT / DELETE | `/api/entries/:id/review` | zur Kontrolle markieren (`{ note }`) / Markierung aufheben |
| POST | `/api/entries/:id/review/done` | Kontrolle erledigt (setzt `lastReviewed`) |
| GET | `/api/review-count` | Anzahl markierter Einträge |
| GET | `/api/search?q=&category=&tag=&tag=&review=1` | Volltextsuche, alle Parameter optional |
| POST | `/api/similar` | ähnliche Einträge zu `{ title, tags, text }` |
| GET | `/api/tags` · `/api/tag-groups` · `/api/categories` | Tags, Überkategorien, Kategorien jeweils mit Anzahl |
| POST | `/api/reindex` | Index neu aufbauen |
| GET | `/api/photos/:file` · `/api/photos/:file/print` | Originalfoto · verkleinerte Druckversion |
| GET / DELETE | `/api/trash` | Papierkorb auflisten / endgültig leeren |
| GET / DELETE | `/api/trash/:id` | gelöschten Eintrag lesen / endgültig löschen |
| POST | `/api/trash/:id/restore` | wiederherstellen |
| GET / DELETE | `/api/trash/file/:file` | einzeln entferntes Foto/PDF ausliefern / endgültig löschen |
| GET | `/api/export/info` | Umfang des Gesamt-PDFs (Einträge, Seiten, geschätzte Größe) |
| POST | `/api/export` | Gesamt-PDF im Hintergrund erstellen |
| GET / DELETE | `/api/export/:id` | Fortschritt / abbrechen |
| GET | `/api/export/:id/file` | fertiges PDF |

## Wie es funktioniert

**Suche** – SQLite FTS5 (`unicode61 remove_diacritics 2`):
- Jedes Wort ist ein Präfix („steril“ → „Sterilisator“), alle Wörter müssen vorkommen. Groß-/Kleinschreibung und Akzente egal.
- Im Titel zusätzlich als Teilwort („material“ → „Büromaterial“); solche Treffer stehen oben.
- Gewichtung (bm25): Titel 10 › Tags 5 › Beschreibung 2 › Text 1 = PDF-Text 1. Höchstens 50 Treffer.
- Filter: Kategorie, mehrere Tags (ODER), „Zu kontrollieren“. Suche und Filter stehen in der URL.
- Snippets werden erst HTML-maskiert, dann mit `<mark>` versehen.

**OCR** – Der Browser schickt das Original und eine gedrehte, verkleinerte Graustufen-Version an
`/api/analyze`; erkannt wird die Graustufen-Version. Liegt die Sicherheit unter `ocrMinConfidence`,
bleibt das Textfeld leer (Druckschrift ≈ 90, Handschrift ≈ 25).

**Ähnliche Einträge** – Beim Anlegen werden Stichwörter aus Titel, Tags und Text (ohne Füllwörter,
einfache Wortstämme) verglichen. Treffer nur bei gemeinsamem längeren Titelwort oder ≥ 2 gemeinsamen
Begriffen, davon einer aus Titel/Tags.

**PDF-Export**
- Einzeleintrag: Druckfenster des Browsers mit Druck-CSS und verkleinerten Fotos (`/print`).
- Alle Einträge: serverseitig mit pdfkit, ein Export gleichzeitig, Datei im System-Temp für 30 min.
  Fotos max. 2000 px, JPEG-Qualität 80 (≈ 1/7 der Originalgröße), im Hintergrund vorberechnet.
  Schrift Noto Sans; Zeichen, die ihr fehlen (Pfeile, ≥ …), werden ersetzt (`printable()` in `exportPdf.js`).

## Grenzen

- Handschrift und eingescannte PDFs ohne Textebene werden nicht erkannt; passwortgeschützte PDFs nicht durchsucht.
- Teilwortsuche nur im Titel; keine Synonyme, keine Umschreibungen („mueller“ ≠ „Müller“).
- Keine Benutzerverwaltung: Wer den Server erreicht, darf alles. Deshalb nur `127.0.0.1`.
- Gleichzeitiges Bearbeiten desselben Eintrags: Die zuletzt gespeicherte Fassung gewinnt.
- WebP-Fotos können nicht in den Gesamt-PDF-Export eingebettet werden.
