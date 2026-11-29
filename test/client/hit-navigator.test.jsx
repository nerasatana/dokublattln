// The hit bar on the detail page: counts the <mark> elements and jumps from one to the next.

import { useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import HitNavigator from '../../client/src/components/HitNavigator.jsx';

// jsdom has no layout, so every element would count as invisible. Simulate it:
// everything is visible except inside [hidden].
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function () {
    return this.closest('[hidden]') ? [] : [{}];
  });
});

/** hits: words in <mark>; hiddenHits: more marks inside a hidden element */
function Page({ hits, hiddenHits = [] }) {
  const ref = useRef(null);
  return (
    <article ref={ref}>
      <p>
        {hits.map((word, i) => (
          <mark key={i}>{word}</mark>
        ))}
      </p>
      <p hidden>
        {hiddenHits.map((word, i) => (
          <mark key={i}>{word}</mark>
        ))}
      </p>
      <HitNavigator containerRef={ref} searchText="test" />
    </article>
  );
}

const status = () => screen.getByRole('status').textContent;
const current = () => document.querySelector('mark.mark-current')?.textContent;
const click = (label) => fireEvent.click(screen.getByRole('button', { name: label }));

describe('HitNavigator', () => {
  it('shows how many hits there are', () => {
    render(<Page hits={['a', 'b', 'c']} />);
    expect(status()).toBe('3 Treffer');
    expect(current()).toBeUndefined();
  });

  it('jumps forward, frames the current hit and starts again after the last', () => {
    render(<Page hits={['a', 'b', 'c']} />);
    click('Nächster Treffer');
    expect([status(), current()]).toEqual(['Treffer 1 von 3', 'a']);
    click('Nächster Treffer');
    click('Nächster Treffer');
    expect(current()).toBe('c');
    click('Nächster Treffer');
    expect([status(), current()]).toEqual(['Treffer 1 von 3', 'a']);
    expect(document.querySelectorAll('mark.mark-current')).toHaveLength(1);
  });

  it('starts at the last hit when going back first', () => {
    render(<Page hits={['a', 'b', 'c']} />);
    click('Vorheriger Treffer');
    expect([status(), current()]).toEqual(['Treffer 3 von 3', 'c']);
  });

  it('scrolls the hit into view', () => {
    render(<Page hits={['a', 'b']} />);
    click('Nächster Treffer');
    expect(document.querySelector('mark.mark-current').scrollIntoView).toHaveBeenCalled();
  });

  it('can be closed', () => {
    render(<Page hits={['a']} />);
    click('Trefferleiste schließen');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('ignores hits that are not visible', () => {
    render(<Page hits={['a']} hiddenHits={['b', 'c']} />);
    expect(status()).toBe('1 Treffer');
  });

  it('is not shown without hits', () => {
    render(<Page hits={[]} />);
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
