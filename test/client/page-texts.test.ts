import { describe, expect, it } from 'vitest';
import { resultsText } from '../../client/src/components/SearchResults.tsx';
import { rangeText } from '../../client/src/components/EntryList.tsx';
import { durationText, remainingText, stepText } from '../../client/src/components/exportTexts.ts';
import i18n from '../../client/src/i18n.ts';
import type { ExportJob } from '#shared/types.ts';

const job = (fields: Partial<ExportJob>) => fields as ExportJob;

describe('resultsText', () => {
  it.each([
    [[1, false, 'pump', '', [], false], '1 hit for “pump”'],
    [[0, false, 'pump', 'Devices', [], false], 'No hits for “pump” in Devices.'],
    [[60, true, 'a', '', [], false], 'More than 60 hits for “a”'],
    [[2, false, '', '', ['Kitchen'], false], '2 entries with the tag “Kitchen”'],
    [[2, false, '', '', ['a', 'b'], false], '2 entries with the tag “a” or “b”'],
    [[3, false, '', '', ['a', 'b', 'c', 'd'], false], '3 entries with one of the 4 selected tags'],
    [[0, false, '', '', [], true], 'Nothing is flagged for review at the moment.'],
    [[1, false, '', '', [], true], '1 entry is flagged for review'],
    [[0, false, '', 'Emergency', [], true], 'No entries in Emergency, flagged for review.'],
  ])('%j → %s', (args, expected) => {
    expect(resultsText(...(args as Parameters<typeof resultsText>))).toBe(expected);
  });

  it.each([
    [[1, false, 'Pumpe', '', [], false], '1 Treffer für „Pumpe“'],
    [[0, false, 'Pumpe', 'Gerät', [], false], 'Keine Treffer für „Pumpe“ in Gerät.'],
    [[60, true, 'a', '', [], false], 'Mehr als 60 Treffer für „a“'],
    [[2, false, '', '', ['a', 'b'], false], '2 Einträge mit dem Tag „a“ oder „b“'],
    [[3, false, '', '', ['a', 'b', 'c', 'd'], false], '3 Einträge mit einem der 4 ausgewählten Tags'],
    [[1, false, '', '', [], true], '1 Eintrag ist zur Kontrolle markiert'],
    [[0, false, '', '', ['a'], false], 'Noch keine Einträge mit dem Tag „a“.'],
    [[0, false, '', 'Notfall', [], true], 'Keine Einträge in Notfall, zur Kontrolle markiert.'],
  ])('in German: %j → %s', (args, expected) => {
    i18n.changeLanguage('de');
    expect(resultsText(...(args as Parameters<typeof resultsText>))).toBe(expected);
  });
});

describe('rangeText', () => {
  it('names the range shown on this page', () => {
    expect(rangeText({ page: 2, pageSize: 12, pageCount: 3, total: 30, entries: Array(12), sort: 'newest' })).toBe(
      '13–24 of 30, newest first',
    );
    expect(rangeText({ page: 3, pageSize: 12, pageCount: 3, total: 25, entries: Array(1), sort: 'oldest' })).toBe(
      '25 of 25, oldest first',
    );
  });

  it('only counts when everything fits on one page', () => {
    expect(rangeText({ page: 1, pageSize: 12, pageCount: 1, total: 1, entries: Array(1), sort: 'newest' })).toBe(
      '1 entry, newest first',
    );
  });
});

describe('export texts', () => {
  it('rounds durations to seconds or minutes', () => {
    expect(durationText(200)).toBe('1 second');
    expect(durationText(45_000)).toBe('45 seconds');
    expect(durationText(150_000)).toBe('3 minutes');
    i18n.changeLanguage('de');
    expect(durationText(200)).toBe('1 Sekunde');
    expect(durationText(150_000)).toBe('3 Minuten');
  });

  it('estimates the remaining time only once there is enough progress', () => {
    expect(remainingText(job({ phase: 'entries', progress: 0.01, elapsedMs: 5000 }))).toBe(
      'Estimating the remaining time …',
    );
    expect(remainingText(job({ phase: 'entries', progress: 0.5, elapsedMs: 20_000 }))).toBe('About 20 seconds left');
    expect(remainingText(job({ phase: 'entries', progress: 0.9, elapsedMs: 9000 }))).toBe('Almost done');
    expect(remainingText(job({ phase: 'finish', progress: 1, elapsedMs: 9000 }))).toBe('Almost done');
  });

  it('describes the current step', () => {
    expect(stepText(job({ phase: 'prepare' }))).toMatch(/Collecting/);
    expect(stepText(job({ phase: 'entries', entriesDone: 4, entriesTotal: 10 }))).toBe('Adding entry 5 of 10');
    expect(stepText(job({ phase: 'entries', entriesDone: 10, entriesTotal: 10 }))).toBe('Adding entry 10 of 10');
  });
});
