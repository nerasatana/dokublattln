// Unreadable photos: the uncertain OCR text sits in a collapsed accordion.

import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import OcrResultNotice from '../../client/src/components/OcrResultNotice.jsx';

const unreadable = { total: 1, readableCount: 0, rawText: 'Uncertain text' };

describe('OcrResultNotice', () => {
  it('shows the uncertain text only after opening the accordion', () => {
    render(<OcrResultNotice result={unreadable} />);
    const summary = screen.getByRole('button', { name: 'Show the uncertain result anyway' });
    expect(summary.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(summary);
    expect(summary.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Uncertain text')).toBeTruthy();
  });

  it('leaves the accordion out when there is no text', () => {
    render(<OcrResultNotice result={{ ...unreadable, rawText: '' }} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
