// Safe: HTML in the text is escaped by the parser and everything is cleaned by DOMPurify.
import { useMemo, type MouseEvent } from 'react';
import DOMPurify from 'dompurify';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { markdown } from '#shared/markdown.ts';
import { highlightRanges } from './Highlighted.tsx';
import i18n from '../i18n.ts';

/** Wraps search hits in <mark> – per text node, so the HTML structure stays intact. */
const highlight = (root: HTMLElement, terms: string[] | null | undefined) => {
  if (!terms?.length) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const text = node.nodeValue ?? '';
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
};

export const markdownToHtml = (
  text: string | null | undefined,
  terms?: string[] | null,
  { tasksClickable = false } = {},
): string => {
  // No async extensions are configured, so parse() returns a string
  const clean = DOMPurify.sanitize(markdown.parse(text ?? '') as string, { USE_PROFILES: { html: true } });
  const root = document.createElement('div');
  root.innerHTML = clean;

  for (const table of root.querySelectorAll('table')) {
    const box = document.createElement('div');
    box.className = 'md-table';
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', i18n.t('markdown.table'));
    table.replaceWith(box);
    box.append(table);
  }
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  for (const box of root.querySelectorAll('input[type="checkbox"]')) {
    box.closest('li')?.classList.add('task-item');
    if (!tasksClickable) continue;
    box.removeAttribute('disabled');
    const label = box.parentElement?.textContent?.trim().slice(0, 120);
    box.setAttribute('aria-label', label || i18n.t('markdown.task'));
  }
  highlight(root, terms);
  return root.innerHTML;
};

interface MarkdownTextProps {
  text: string | null | undefined;
  terms?: string[] | null;
  className?: string;
  onToggleTask?: (index: number, checked: boolean) => void;
}

const MarkdownText = ({ text, terms, className = '', onToggleTask }: MarkdownTextProps) => {
  const termKey = terms?.join('|') ?? '';
  const tasksClickable = Boolean(onToggleTask);
  const html = useMemo(
    () => markdownToHtml(text, terms, { tasksClickable }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, termKey, tasksClickable],
  );
  if (!text?.trim()) return <Typography className='body-text'>–</Typography>;

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const box = event.target;
    if (!onToggleTask || !(box instanceof HTMLInputElement) || box.type !== 'checkbox') return;
    const boxes = [...event.currentTarget.querySelectorAll('input[type="checkbox"]')];
    onToggleTask(boxes.indexOf(box), box.checked);
  };

  return (
    <Box
      className={`markdown-body ${className}`.trim()}
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export default MarkdownText;
