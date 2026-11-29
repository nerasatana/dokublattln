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

// Positions of the task checkboxes ("[ ]" / "[x]") in display order. Tokens are searched in order,
// so a "[ ]" in normal text or a code block is never mistaken for a checkbox.
export function taskPositions(text) {
  const positions = [];
  let cursor = 0;
  const walk = (tokens = []) => {
    for (const token of tokens) {
      if (token.type === 'checkbox') {
        const at = text.indexOf(token.raw.trim(), cursor);
        if (at >= 0) positions.push(at);
        cursor = at >= 0 ? at + 3 : cursor;
        continue;
      }
      const start = token.raw ? text.indexOf(token.raw, cursor) : -1;
      if (start >= 0) cursor = start;
      walk(token.items ?? token.tokens);
      if (start >= 0) cursor = Math.max(cursor, start + token.raw.length);
    }
  };
  walk(markdown.lexer(text));
  return positions;
}

/** The text with checkbox number `index` ticked or unticked; null if there is no such checkbox. */
export function setTask(text, index, checked) {
  const normalized = (text ?? '').replace(/\r\n?/g, '\n');
  const at = taskPositions(normalized)[index];
  if (at === undefined) return null;
  return normalized.slice(0, at) + (checked ? '[x]' : '[ ]') + normalized.slice(at + 3);
}

export const TABLE_TEMPLATE = '| Spalte 1 | Spalte 2 |\n| --- | --- |\n| Inhalt | Inhalt |\n';
