// Safe: HTML in the text is escaped by the parser and everything is cleaned by DOMPurify.
import { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { markdown } from '../../../shared/markdown.js';
import { highlightRanges } from './Highlighted.jsx';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

/** Wraps search hits in <mark> – per text node, so the HTML structure stays intact. */
function highlight(root, terms) {
  if (!terms?.length) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue;
    const ranges = highlightRanges(text, terms);
    if (!ranges.length) continue;
    const fragment = document.createDocumentFragment();
    let position = 0;
    for (const [start, end] of ranges) {
      if (start > position) fragment.append(text.slice(position, start));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(start, end);
      fragment.append(mark);
      position = end;
    }
    fragment.append(text.slice(position));
    node.replaceWith(fragment);
  }
}

export function markdownToHtml(text, terms, { tasksClickable = false } = {}) {
  const clean = DOMPurify.sanitize(markdown.parse(text ?? ''), { USE_PROFILES: { html: true } });
  const root = document.createElement('div');
  root.innerHTML = clean;

  for (const table of root.querySelectorAll('table')) {
    const box = document.createElement('div');
    box.className = 'md-table';
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Tabelle');
    table.replaceWith(box);
    box.append(table);
  }
  for (const link of root.querySelectorAll('a[href]')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  for (const box of root.querySelectorAll('input[type="checkbox"]')) {
    box.closest('li')?.classList.add('task-item');
    if (!tasksClickable) continue;
    box.removeAttribute('disabled');
    box.setAttribute('aria-label', box.parentElement.textContent.trim().slice(0, 120) || 'Aufgabe');
  }
  highlight(root, terms);
  return root.innerHTML;
}

/** onToggleTask(index, checked): makes the checkboxes ("- [ ] …") clickable. */
export default function MarkdownText({ text, terms, className = '', onToggleTask }) {
  const termKey = terms?.join('|') ?? '';
  const tasksClickable = Boolean(onToggleTask);
  const html = useMemo(
    () => markdownToHtml(text, terms, { tasksClickable }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, termKey, tasksClickable],
  );
  if (!text?.trim()) return <Typography className="body-text">–</Typography>;

  function handleClick(event) {
    const box = event.target;
    if (!onToggleTask || !box.matches?.('input[type="checkbox"]')) return;
    const boxes = [...event.currentTarget.querySelectorAll('input[type="checkbox"]')];
    onToggleTask(boxes.indexOf(box), box.checked);
  }

  return (
    <Box
      className={`markdown-body ${className}`.trim()}
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
