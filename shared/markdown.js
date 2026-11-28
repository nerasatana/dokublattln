// Markdown in the text field of an entry ("Text vom Foto" / "Weitere Inhalte").
// One parser configuration for the browser (display) and the server (PDF export), so both agree.
//   gfm: tables, ~~strikethrough~~, autolinks   breaks: a single line break stays a line break
//   (important for recognized text, which was plain text with line breaks before Markdown support).

import { Marked } from 'marked';

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const markdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // HTML typed into the field is shown as text, never interpreted
    html: ({ text }) => escapeHtml(text),
  },
});

/** Block tokens for own renderers (PDF export). */
export const markdownTokens = (text) => markdown.lexer(text ?? '');

/** Template for the "insert table" button in the form. */
export const TABLE_TEMPLATE = '| Spalte 1 | Spalte 2 |\n| --- | --- |\n| Inhalt | Inhalt |\n';
