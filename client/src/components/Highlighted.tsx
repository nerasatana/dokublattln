import type { ReactNode } from 'react';
// Highlights search terms with the same rules as the search (word start, umlauts ignored).

/** Simplify per character so positions match the original exactly. */
const simplify = (text: string): string => {
  let result = '';
  for (const chars of text) {
    const v = chars.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    result += v.length === chars.length ? v : chars;
  }
  return result;
};

export const searchTerms = (searchText: string): string[] => {
  return (searchText.match(/[\p{L}\p{N}]+/gu) ?? []).map(simplify);
};

export const highlightRanges = (
  text: string | null | undefined,
  terms: string[] | null | undefined,
  anywhere = false,
): [number, number][] => {
  if (!text || !terms?.length) return [];
  // anywhere: terms with 3+ characters also hit inside a word (like the title search)
  const wordStart = `(?<![\\p{L}\\p{N}])(?:${terms.join('|')})[\\p{L}\\p{N}]*`;
  const long = anywhere ? terms.filter((t) => t.length >= 3) : [];
  const pattern = new RegExp(long.length ? `(?:${long.join('|')})|${wordStart}` : wordStart, 'gu');
  return [...simplify(text).matchAll(pattern)].map((m): [number, number] => [m.index, m.index + m[0].length]);
};

interface HighlightedProps {
  text: string;
  terms?: string[] | null;
  anywhere?: boolean;
}

const Highlighted = ({ text, terms, anywhere = false }: HighlightedProps) => {
  const ranges = highlightRanges(text, terms, anywhere);
  if (!ranges.length) return text;

  const parts: ReactNode[] = [];
  let position = 0;
  for (const [start, end] of ranges) {
    if (start > position) parts.push(text.slice(position, start));
    parts.push(<mark key={start}>{text.slice(start, end)}</mark>);
    position = end;
  }
  parts.push(text.slice(position));
  return parts;
};

export default Highlighted;
