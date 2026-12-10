// "Nach oben" button: only visible after scrolling down, scrolls up and moves the focus to the title.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ScrollToTop from '../../client/src/components/ScrollToTop.tsx';

const scrollTo = (y: number) => {
  window.scrollY = y;
  act(() => window.dispatchEvent(new Event('scroll')));
};

const renderPage = () => {
  render(
    <main>
      <h1>Langer Eintrag</h1>
      <ScrollToTop />
    </main>,
  );
};

// While hidden (visibility: hidden) the button is not in the accessibility tree
const isVisible = () => screen.queryByRole('button', { name: 'Back to top' }) !== null;

beforeEach(() => {
  window.innerHeight = 800;
  window.scrollTo = vi.fn();
});
afterEach(() => {
  window.scrollY = 0;
});

describe('scroll to top', () => {
  it('appears only after scrolling down more than one screen height', () => {
    renderPage();
    expect(isVisible()).toBe(false);
    scrollTo(500);
    expect(isVisible()).toBe(false);
    scrollTo(1200);
    expect(isVisible()).toBe(true);
    scrollTo(100);
    expect(isVisible()).toBe(false);
  });

  it('scrolls to the top and moves the focus to the title', () => {
    renderPage();
    scrollTo(2000);
    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Langer Eintrag' }));
  });

  it('jumps without animation when reduced motion is preferred', () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) => ({ ...matchMedia(query), matches: query.includes('reduce') });
    try {
      renderPage();
      scrollTo(2000);
      fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    } finally {
      window.matchMedia = matchMedia;
    }
  });
});
