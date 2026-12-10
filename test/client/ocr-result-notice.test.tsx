// Unreadable photos: the uncertain OCR text sits in a collapsed accordion.

import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import OcrResultNotice, { type OcrResult } from '../../client/src/components/OcrResultNotice.tsx';

const unreadable: OcrResult = {
  total: 1,
  readableCount: 0,
  rawText: 'Uncertain text',
  noOcr: false,
  seconds: '1.0',
  text: '',
  suggestedTitle: '',
};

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
