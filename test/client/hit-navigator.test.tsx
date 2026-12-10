import { useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import HitNavigator from '../../client/src/components/HitNavigator.tsx';

// jsdom has no layout: simulate that everything is visible except inside [hidden].
beforeEach(() => {
  // Needs the element as `this`, which an arrow function does not get
  // eslint-disable-next-line no-restricted-syntax
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
    return (this.closest('[hidden]') ? [] : [{}]) as unknown as DOMRectList;
  });
});

const Page = ({ hits, hiddenHits = [] }: { hits: string[]; hiddenHits?: string[] }) => {
  const ref = useRef<HTMLElement>(null);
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
      <HitNavigator containerRef={ref} searchText='test' />
    </article>
  );
};

const status = () => screen.getByRole('status').textContent;
const current = () => document.querySelector('mark.mark-current')?.textContent;
const click = (label: string) => fireEvent.click(screen.getByRole('button', { name: label }));

describe('HitNavigator', () => {
  it('shows how many hits there are', () => {
    render(<Page hits={['a', 'b', 'c']} />);
    expect(status()).toBe('3 hits');
    expect(current()).toBeUndefined();
  });

  it('jumps forward, frames the current hit and starts again after the last', () => {
    render(<Page hits={['a', 'b', 'c']} />);
    click('Next hit');
    expect([status(), current()]).toEqual(['Hit 1 of 3', 'a']);
    click('Next hit');
    click('Next hit');
    expect(current()).toBe('c');
    click('Next hit');
    expect([status(), current()]).toEqual(['Hit 1 of 3', 'a']);
    expect(document.querySelectorAll('mark.mark-current')).toHaveLength(1);
  });

  it('starts at the last hit when going back first', () => {
    render(<Page hits={['a', 'b', 'c']} />);
    click('Previous hit');
    expect([status(), current()]).toEqual(['Hit 3 of 3', 'c']);
  });

  it('scrolls the hit into view', () => {
    render(<Page hits={['a', 'b']} />);
    click('Next hit');
    expect(document.querySelector('mark.mark-current')!.scrollIntoView).toHaveBeenCalled();
  });

  it('can be closed', () => {
    render(<Page hits={['a']} />);
    click('Close the hit bar');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('ignores hits that are not visible', () => {
    render(<Page hits={['a']} hiddenHits={['b', 'c']} />);
    expect(status()).toBe('1 hit');
  });

  it('is not shown without hits', () => {
    render(<Page hits={[]} />);
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
