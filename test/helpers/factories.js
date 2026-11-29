// Test data with sensible defaults – only override what a test is about:
//   entryInput({ title: '' })            → form data with an empty title
//   storedEntry({ tags: ['a', 'b'] })    → a complete entry as the server stores it

/** Form data as the browser sends it to POST/PUT /api/entries. Valid as is. */
export function entryInput(overrides = {}) {
  return {
    title: 'Testeintrag',
    category: 'Sonstiges',
    tags: ['Test'],
    description: 'Eine Beschreibung für den Test.',
    ocrText: '',
    ...overrides,
  };
}

/** A complete entry (all fields) as entryToMarkdown expects and markdownToEntry returns it. */
export function storedEntry(overrides = {}) {
  return {
    id: '20261128-090000-test',
    title: 'Testeintrag',
    category: 'Gerät',
    tags: ['Küche', 'Wartung'],
    created: '2026-11-28T08:00:00.000Z',
    updated: '2026-11-28T09:00:00.000Z',
    photos: [],
    attachments: [],
    links: [],
    review: null,
    lastReviewed: null,
    description: 'Beschreibung mit Ümlauten.',
    ocrText: 'Text vom Foto.',
    ...overrides,
  };
}
