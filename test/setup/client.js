import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Vitest runs without globals, so cleanup isn't automatic
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

Element.prototype.scrollIntoView ??= vi.fn();
window.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
});
