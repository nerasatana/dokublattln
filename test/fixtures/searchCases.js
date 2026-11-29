// Search rules that the server search AND the highlighting in the browser must follow alike.
// Both test/server/search.test.js and test/client/highlight.test.js run every row –
// add a row here and both sides are checked.
//
// One search word per row: with several words the server needs ALL of them, the highlighting marks
// each one – that difference is intended and tested separately.

export const SEARCH_CASES = [
  { rule: 'finds word starts', query: 'steril', text: 'Der Sterilisator steht im Lager.', found: true },
  { rule: 'finds whole words', query: 'Lager', text: 'Der Sterilisator steht im Lager.', found: true },
  { rule: 'ignores case', query: 'GERÄT', text: 'das gerät ist neu', found: true },
  { rule: 'ignores umlauts', query: 'gerat', text: 'Das Gerät ist neu.', found: true },
  { rule: 'ignores accents', query: 'café', text: 'Im Cafe nebenan', found: true },
  { rule: 'finds numbers', query: '144', text: 'Rettung: 144', found: true },
  { rule: 'not inside a word', query: 'wartung', text: 'Die Gerätewartung ist fällig.', found: false },
  { rule: 'not a different word', query: 'Tonne', text: 'Der Toner ist leer.', found: false },
];
