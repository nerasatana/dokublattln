// Test data with sensible defaults – only override what a test is about.

import type { Entry } from '#shared/types.ts';

// Overrides may also be invalid on purpose (validation tests)
export const entryInput = (overrides: Record<string, unknown> = {}) => {
  return {
    title: 'Testeintrag',
    category: 'Sonstiges',
    tags: ['Test'],
    description: 'Eine Beschreibung für den Test.',
    ocrText: '',
    ...overrides,
  };
};

export const storedEntry = (overrides: Partial<Entry> = {}): Entry => {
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
};
