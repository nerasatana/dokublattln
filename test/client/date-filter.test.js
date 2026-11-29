// Date filter: days in the URL, the texts for the period, the quick choices and what is sent to the server.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { periodText, presets, validDay } from '../../client/src/components/DateFilter.jsx';
import { search } from '../../client/src/api.js';

describe('validDay', () => {
  it.each([
    ['2026-11-29', '2026-11-29'],
    ['2026-02-29', ''], // no such day
    ['29.11.2026', ''],
    ['quatsch', ''],
    [null, ''],
  ])('%s → "%s"', (input, expected) => {
    expect(validDay(input)).toBe(expected);
  });
});

describe('periodText', () => {
  it.each([
    ['2026-11-01', '2026-11-28', 'zwischen 01.11.2026 und 28.11.2026'],
    ['2026-11-28', '2026-11-28', 'am 28.11.2026'],
    ['2026-11-01', '', 'ab 01.11.2026'],
    ['', '2026-11-28', 'bis 28.11.2026'],
    ['', '', ''],
  ])('%s – %s', (from, to, expected) => {
    expect(periodText(from, to)).toBe(expected);
  });
});

describe('presets', () => {
  it('count back from today, including today', () => {
    const today = new Date(2026, 2, 1); // 1 March 2026 – across the end of February
    expect(presets(today).map((p) => [p.label, p.from])).toEqual([
      ['Letzte 7 Tage', '2026-02-23'],
      ['Letzte 30 Tage', '2026-01-31'],
      ['Letzte 12 Monate', '2025-03-02'],
      ['Dieses Jahr', '2026-01-01'],
    ]);
  });
});

describe('search request', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends whole local days: from the start of "from" to the start of the day after "to"', async () => {
    const fetch = vi.fn(
      async () => new Response('{"results":[]}', { headers: { 'content-type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetch);

    await search({ q: 'x', from: '2026-11-01', to: '2026-11-28' });
    const params = new URL(fetch.mock.calls[0][0], 'http://localhost').searchParams;

    expect(params.get('from')).toBe(new Date(2026, 10, 1).toISOString());
    expect(params.get('to')).toBe(new Date(2026, 10, 29).toISOString());
  });
});
