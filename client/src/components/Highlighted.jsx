// Highlights search terms with the same rules as the search (word start, umlauts ignored).
// Returns React elements, not HTML.

/** Simplify per character so positions match the original exactly. */
function simplify(text) {
  let result = '';
  for (const chars of text) {
    const v = chars.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    result += v.length === chars.length ? v : chars;
  }
  return result;
}

export function searchTerms(searchText) {
  return (searchText.match(/[\p{L}\p{N}]+/gu) ?? []).map(simplify);
}

/** [start, end) ranges of all hits in `text` – also used for highlighting inside rendered Markdown. */
export function highlightRanges(text, terms, anywhere = false) {
  if (!text || !terms?.length) return [];
  // anywhere: terms with 3+ characters also hit inside a word – titles are searched that way too
  const wordStart = `(?<![\\p{L}\\p{N}])(?:${terms.join('|')})[\\p{L}\\p{N}]*`;
  const long = anywhere ? terms.filter((t) => t.length >= 3) : [];
  const pattern = new RegExp(long.length ? `(?:${long.join('|')})|${wordStart}` : wordStart, 'gu');
  return [...simplify(text).matchAll(pattern)].map((m) => [m.index, m.index + m[0].length]);
}

export default function Highlighted({ text, terms, anywhere = false }) {
  const ranges = highlightRanges(text, terms, anywhere);
  if (!ranges.length) return text;

  const parts = [];
  let position = 0;
  for (const [start, end] of ranges) {
    if (start > position) parts.push(text.slice(position, start));
    parts.push(<mark key={start}>{text.slice(start, end)}</mark>);
    position = end;
  }
  parts.push(text.slice(position));
  return parts;
}
