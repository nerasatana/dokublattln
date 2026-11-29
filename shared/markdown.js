// One Markdown configuration for the browser and the PDF export, so both agree.
// breaks: a single line break stays one (recognized text was plain text with line breaks).

import { Marked } from 'marked';
import { escapeHtml } from './html.js';

export const markdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // HTML typed into the field is shown as text, never interpreted
    html: ({ text }) => escapeHtml(text),
  },
});

export const markdownTokens = (text) => markdown.lexer(text ?? '');

export const TABLE_TEMPLATE = '| Spalte 1 | Spalte 2 |\n| --- | --- |\n| Inhalt | Inhalt |\n';
