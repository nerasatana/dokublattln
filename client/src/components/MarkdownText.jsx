// Shows the text field of an entry as formatted Markdown (tables, lists, headings, bold …).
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

export function markdownToHtml(text, terms) {
  const clean = DOMPurify.sanitize(markdown.parse(text ?? ''), { USE_PROFILES: { html: true } });
  const root = document.createElement('div');
  root.innerHTML = clean;

  // Wide tables scroll inside their own box instead of widening the page
  for (const table of root.querySelectorAll('table')) {
    const box = document.createElement('div');
    box.className = 'md-table';
    box.tabIndex = 0; // scrollable with the keyboard
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Tabelle');
    table.replaceWith(box);
    box.append(table);
  }
  // Links open in a new tab and pass no data to the target
  for (const link of root.querySelectorAll('a[href]')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  highlight(root, terms);
  return root.innerHTML;
}

export default function MarkdownText({ text, terms, className = '' }) {
  const termKey = terms?.join('|') ?? '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => markdownToHtml(text, terms), [text, termKey]);
  if (!text?.trim()) return <Typography variant="body1" className="body-text">–</Typography>;
  return <Box className={`markdown-body ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
}
