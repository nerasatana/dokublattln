// Highlighting of search words in the browser – must follow the same rules as the server search.

import { describe, expect, it } from 'vitest';
import { highlightRanges, searchTerms } from '../../client/src/components/Highlighted.jsx';
import { SEARCH_CASES } from '../fixtures/searchCases.js';

/** The highlighted parts of a text, e.g. ['Sterilisator'] */
const marked = (text, query, anywhere) =>
  highlightRanges(text, searchTerms(query), anywhere).map(([start, end]) => text.slice(start, end));

describe('same rules as the server search', () => {
  // Same rows as test/server/search.test.js
  it.each(SEARCH_CASES.map((c) => [c.rule, c.query, c.found, c.text]))('%s: "%s" → found: %s', (_, q, found, text) => {
    expect(marked(text, q).length > 0).toBe(found);
  });
});

describe('highlightRanges', () => {
  it('marks the whole word from its start', () => {
    expect(marked('Der Sterilisator steht', 'steril')).toEqual(['Sterilisator']);
  });

  it('marks every occurrence and every search word', () => {
    expect(marked('Toner hier, Toner dort, Papier', 'toner papier')).toEqual(['Toner', 'Toner', 'Papier']);
  });

  it('keeps the original spelling and positions with umlauts', () => {
    expect(marked('Übergabe der Schlüssel', 'schlussel')).toEqual(['Schlüssel']);
  });

  it('marks inside words in titles ("anywhere") – from 3 characters on', () => {
    expect(marked('Telefonnummern', 'nummern', true)).toEqual(['nummern']);
    expect(marked('Telefonnummern', 'nu', true)).toEqual([]);
  });

  it('returns nothing without text or search words', () => {
    expect(highlightRanges('', ['a'])).toEqual([]);
    expect(highlightRanges('Text', [])).toEqual([]);
  });

  it('is not tripped up by regex characters in the search', () => {
    expect(() => marked('a.b (c) [d]', '.*( [ \\')).not.toThrow();
  });
});
