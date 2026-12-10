import { describe, expect, it } from 'vitest';
import { printable } from '../../server/exportPdf.ts';

describe('printable', () => {
  it.each([
    ['plain text and umlauts stay', 'Größe: 4 °C – äöü ß', 'Größe: 4 °C – äöü ß'],
    ['comparison signs', 'Wert ≥ 5 und ≤ 10', 'Wert >= 5 und <= 10'],
    ['arrows', 'A → B ← C', 'A -> B <- C'],
    ['check marks', '✓ erledigt ✗ offen', '(ok) erledigt (x) offen'],
    ['checkboxes', '☐ offen ☑ fertig', '[ ] offen [x] fertig'],
  ])('%s', (_, input, expected) => {
    expect(printable(input)).toBe(expected);
  });
});
