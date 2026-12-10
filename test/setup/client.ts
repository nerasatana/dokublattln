import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import i18n from '../../client/src/i18n.ts';

// Vitest runs without globals, so cleanup isn't automatic
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  if (i18n.language !== 'en') i18n.changeLanguage('en');
});

Element.prototype.scrollIntoView ??= vi.fn();
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList;
