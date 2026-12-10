import tokensCss from './tokens.css?raw';

// Custom properties of one rule block in tokens.css, e.g. { primary: '#3b6b29', … }.
const readBlock = (css: string, selector: string): Record<string, string> => {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const start = plain.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`tokens.css: block "${selector}" is missing`);
  const body = plain.slice(plain.indexOf('{', start) + 1, plain.indexOf('}', start));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
};

const light = readBlock(tokensCss, ':root');

/** The values of tokens.css per theme – for code that needs real colours instead of var(--…). */
export const tokens = {
  light,
  dark: { ...light, ...readBlock(tokensCss, ":root[data-theme='dark']") },
};
