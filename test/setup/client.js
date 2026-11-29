// Runs before every frontend test file.

import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Remove rendered components after each test (Vitest runs without globals, so it isn't automatic)
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

// Browser APIs that jsdom doesn't provide
Element.prototype.scrollIntoView ??= vi.fn();
window.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
});
