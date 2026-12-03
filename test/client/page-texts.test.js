import { describe, expect, it } from 'vitest';
import { resultsText } from '../../client/src/components/SearchResults.jsx';
import { rangeText } from '../../client/src/components/EntryList.jsx';
import { durationText, remainingText, stepText } from '../../client/src/components/exportTexts.js';

describe('resultsText', () => {
  it.each([
    [[1, false, 'Pumpe', '', [], false], '1 Treffer für „Pumpe“'],
    [[0, false, 'Pumpe', 'Gerät', [], false], 'Keine Treffer für „Pumpe“ in Gerät.'],
    [[60, true, 'a', '', [], false], 'Mehr als 60 Treffer für „a“'],
    [[2, false, '', '', ['Küche'], false], '2 Einträge mit dem Tag „Küche“'],
    [[3, false, '', '', ['a', 'b', 'c', 'd'], false], '3 Einträge mit einem der 4 ausgewählten Tags'],
    [[0, false, '', '', [], true], 'Zurzeit ist nichts zur Kontrolle markiert.'],
    [[1, false, '', '', [], true], '1 Eintrag ist zur Kontrolle markiert'],
    [[0, false, '', 'Notfall', [], true], 'Keine Einträge in Notfall, zur Kontrolle markiert.'],
  ])('%j → %s', (args, expected) => {
    expect(resultsText(...args)).toBe(expected);
  });
});

describe('rangeText', () => {
  it('names the range shown on this page', () => {
    expect(rangeText({ page: 2, pageSize: 12, pageCount: 3, total: 30, entries: Array(12), sort: 'newest' })).toBe(
      '13–24 von 30, neueste zuerst',
    );
    expect(rangeText({ page: 3, pageSize: 12, pageCount: 3, total: 25, entries: Array(1), sort: 'oldest' })).toBe(
      '25 von 25, älteste zuerst',
    );
  });

  it('only counts when everything fits on one page', () => {
    expect(rangeText({ page: 1, pageSize: 12, pageCount: 1, total: 1, entries: Array(1), sort: 'newest' })).toBe(
      '1 Eintrag, neueste zuerst',
    );
  });
});

describe('export texts', () => {
  it('rounds durations to seconds or minutes', () => {
    expect(durationText(200)).toBe('1 Sekunde');
    expect(durationText(45_000)).toBe('45 Sekunden');
    expect(durationText(150_000)).toBe('3 Minuten');
  });

  it('estimates the remaining time only once there is enough progress', () => {
    expect(remainingText({ phase: 'entries', progress: 0.01, elapsedMs: 5000 })).toBe('Restzeit wird berechnet …');
    expect(remainingText({ phase: 'entries', progress: 0.5, elapsedMs: 20_000 })).toBe('Noch etwa 20 Sekunden');
    expect(remainingText({ phase: 'entries', progress: 0.9, elapsedMs: 9000 })).toBe('Gleich fertig');
    expect(remainingText({ phase: 'finish', progress: 1, elapsedMs: 9000 })).toBe('Gleich fertig');
  });

  it('describes the current step', () => {
    expect(stepText({ phase: 'prepare' })).toMatch(/gesammelt/);
    expect(stepText({ phase: 'entries', entriesDone: 4, entriesTotal: 10 })).toBe('Eintrag 5 von 10 wird eingefügt');
    expect(stepText({ phase: 'entries', entriesDone: 10, entriesTotal: 10 })).toBe('Eintrag 10 von 10 wird eingefügt');
  });
});
