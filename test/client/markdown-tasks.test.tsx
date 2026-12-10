import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import MarkdownText from '../../client/src/components/MarkdownText.tsx';

const TEXT = 'Offene Punkte:\n\n- [ ] Schlüssel\n- [x] Rundgang\n- normaler Punkt';
const boxes = (container: HTMLElement) => [...container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];

describe('MarkdownText checklists', () => {
  it('stays read-only without a handler', () => {
    const { container } = render(<MarkdownText text={TEXT} />);
    expect(boxes(container).map((b) => b.disabled)).toEqual([true, true]);
  });

  it('reports the clicked checkbox with its new state', () => {
    const onToggleTask = vi.fn();
    const { container } = render(<MarkdownText text={TEXT} onToggleTask={onToggleTask} />);
    expect(boxes(container).map((b) => b.disabled)).toEqual([false, false]);

    fireEvent.click(boxes(container)[1]);
    expect(onToggleTask).toHaveBeenCalledWith(1, false);
    fireEvent.click(boxes(container)[0]);
    expect(onToggleTask).toHaveBeenLastCalledWith(0, true);
  });

  it('names each checkbox after its item and marks only task items', () => {
    const { container } = render(<MarkdownText text={TEXT} onToggleTask={() => {}} />);

    expect(boxes(container).map((b) => b.getAttribute('aria-label'))).toEqual(['Schlüssel', 'Rundgang']);
    expect(container.querySelectorAll('li.task-item')).toHaveLength(2);
  });

  it('ignores clicks elsewhere in the text', () => {
    const onToggleTask = vi.fn();
    const { container } = render(<MarkdownText text={TEXT} onToggleTask={onToggleTask} />);
    fireEvent.click(container.querySelector('p')!);
    expect(onToggleTask).not.toHaveBeenCalled();
  });
});
