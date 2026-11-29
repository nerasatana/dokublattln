// Rendering the entry text: Markdown → HTML. Entry text can come from anywhere (OCR, copied text),
// so nothing executable may get through.

import { describe, expect, it } from 'vitest';
import { markdownToHtml } from '../../client/src/components/MarkdownText.jsx';

/** Renders into a detached element for checking with DOM methods */
function render(text, terms) {
  const root = document.createElement('div');
  root.innerHTML = markdownToHtml(text, terms);
  return root;
}

describe('security', () => {
  it.each([
    ['a script tag', '<script>window.hacked = true</script>', 'script'],
    ['an inline event handler', '<img src="x" onerror="window.hacked = true">', '[onerror]'],
    ['an iframe', '<iframe src="https://example.com"></iframe>', 'iframe'],
    ['a javascript: link', '[klick](javascript:alert(1))', 'a[href^="javascript"]'],
    ['a javascript: link in HTML', '<a href="javascript:alert(1)">x</a>', 'a[href^="javascript"]'],
  ])('removes %s', (_, text, selector) => {
    expect(render(text).querySelector(selector)).toBeNull();
  });
});

describe('formatting', () => {
  it('renders headings, lists and emphasis', () => {
    const root = render('## Titel\n\n- **fett**\n- zwei');
    expect(root.querySelector('h2')?.textContent).toBe('Titel');
    expect(root.querySelectorAll('li')).toHaveLength(2);
    expect(root.querySelector('strong')?.textContent).toBe('fett');
  });

  it('opens links in a new tab without passing data', () => {
    const link = render('[Beispiel](https://example.at)').querySelector('a');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('puts tables in their own scrollable box', () => {
    const box = render('| a | b |\n| --- | --- |\n| 1 | 2 |').querySelector('.md-table');
    expect(box?.querySelector('table')).not.toBeNull();
    expect(box.getAttribute('tabindex')).toBe('0');
  });
});

describe('search highlighting', () => {
  it('marks hits without breaking the structure', () => {
    const root = render('**Schlüssel** abgeben, [Schlüsselliste](https://a.at)', ['schlussel']);
    const marks = [...root.querySelectorAll('mark')].map((m) => m.textContent);

    expect(marks).toEqual(['Schlüssel', 'Schlüsselliste']);
    expect(root.querySelector('strong > mark')).not.toBeNull();
    expect(root.querySelector('a > mark')).not.toBeNull();
  });
});
