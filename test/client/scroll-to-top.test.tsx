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
  return screen.getByRole('button', { name: 'Back to top', hidden: true });
};

const isVisible = (button: HTMLElement) => button.classList.contains('scroll-top-visible');

beforeEach(() => {
  window.innerHeight = 800;
  window.scrollTo = vi.fn();
});
afterEach(() => {
  window.scrollY = 0;
});

describe('scroll to top', () => {
  it('appears only after scrolling down more than one screen height', () => {
    const button = renderPage();
    expect(isVisible(button)).toBe(false);
    scrollTo(500);
    expect(isVisible(button)).toBe(false);
    scrollTo(1200);
    expect(isVisible(button)).toBe(true);
    scrollTo(100);
    expect(isVisible(button)).toBe(false);
  });

  it('scrolls to the top and moves the focus to the title', () => {
    const button = renderPage();
    scrollTo(2000);
    fireEvent.click(button);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Langer Eintrag' }));
  });

  it('jumps without animation when reduced motion is preferred', () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) => ({ ...matchMedia(query), matches: query.includes('reduce') });
    try {
      const button = renderPage();
      scrollTo(2000);
      fireEvent.click(button);
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    } finally {
      window.matchMedia = matchMedia;
    }
  });
});
