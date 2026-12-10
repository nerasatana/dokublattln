/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { tokens } from '../../client/src/designTokens.ts';
import { muiThemes, paletteFor } from '../../client/src/muiTheme.ts';

const SRC = path.resolve(import.meta.dirname, '../../client/src');
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/;

const sourceFiles = (dir: string): string[] => {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const file = path.join(dir, d.name);
    if (d.isDirectory()) return sourceFiles(file);
    return /\.(tsx?|css)$/.test(d.name) && d.name !== 'tokens.css' ? [file] : [];
  });
};

// Print styles may use fixed ink-on-paper colours and sizes, so @media print blocks are left out.
const withoutPrintBlocks = (css: string) => {
  let out = '';
  let i = 0;
  for (let at = css.indexOf('@media print', i); at >= 0; at = css.indexOf('@media print', i)) {
    out += css.slice(i, at);
    let depth = 0;
    let j = css.indexOf('{', at);
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      if (css[j] === '}' && --depth === 0) break;
    }
    i = j + 1;
  }
  return out + css.slice(i);
};

describe('design tokens', () => {
  it('reads both themes from tokens.css', () => {
    expect(tokens.light.primary).toBe('#3b6b29');
    expect(tokens.dark.primary).toBe('#9fcf6a');
    expect(tokens.dark.radius).toBe(tokens.light.radius);
  });

  it('defines every dark colour in the light theme too', () => {
    expect(Object.keys(tokens.dark).filter((name) => !(name in tokens.light))).toEqual([]);
  });

  it('builds the MUI palette from the tokens, with the same values as before', () => {
    expect(paletteFor('light')).toMatchObject({
      primary: { main: '#3b6b29', light: '#628853', dark: '#2e5520', contrastText: '#ffffff' },
      error: { main: '#a51f15', contrastText: '#ffffff' },
      background: { default: '#f5f2e9', paper: '#fffdf8' },
      text: { primary: '#1f2a1c', secondary: '#585c4c' },
      divider: '#e3ddcc',
    });
    expect(paletteFor('dark')).toMatchObject({
      primary: { main: '#9fcf6a', light: '#b2d888', dark: '#b8de8d', contrastText: '#142010' },
      error: { main: '#fd8a80', contrastText: '#1a0605' },
      background: { default: '#1e2022', paper: '#26282b' },
      text: { primary: '#eceeea', secondary: '#b8bcb6' },
      divider: '#3a3d41',
    });
    expect(muiThemes.dark.palette.primary.main).toBe(tokens.dark.primary);
  });

  it('has no colour values outside tokens.css', () => {
    expect(linesMatching((line) => COLOUR.test(line))).toEqual([]);
  });

  it('uses the radius and font size scales instead of fixed values', () => {
    expect(linesMatching((line) => FIXED_SIZE.some((pattern) => pattern.test(line)))).toEqual([]);
  });
});

// Allowed besides var(--…) and MUI's theme.shape: 0, 50 % (circles), inherit, 1rem / % (base size) and em.
const FIXED_SIZE = [
  /border-radius: (?!var\(--|0;|50%|inherit)[^;]+;/,
  /font-size: (?!var\(--|inherit|1rem;|[\d.]+(?:em|%);)[^;]+;/,
  /borderRadius: (?!'var\(--|0\b|'50%'|'inherit'|parseFloat\(tokens|theme\.shape|Number\(theme\.shape|`0 0 \$\{Number\(theme\.shape)[^,}]+/,
  /fontSize: (?!'var\(--|'inherit'|'1rem'|'[\d.]+em'|small \? 'var\(--)[^,}]+/,
];

const linesMatching = (test: (line: string) => boolean) => {
  return sourceFiles(SRC).flatMap((file) => {
    let text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    text = withoutPrintBlocks(text);
    return text
      .split('\n')
      .filter((line) => !line.trim().startsWith('//') && test(line))
      .map((line) => `${path.relative(SRC, file)}: ${line.trim()}`);
  });
};
