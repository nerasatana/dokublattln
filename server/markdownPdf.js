// Renders the Markdown of an entry's text field into a pdfkit document (PDF export).
// Covers what the form offers: paragraphs with line breaks, bold/italic/links, headings,
// lists (nested), tables (header repeated after a page break), quotes, code, rules.
// Same parser configuration as the browser (shared/markdown.js).

import { markdownTokens } from '../shared/markdown.js';

const FONT_SIZE = 10.5;
const LINE_GAP = 2.5;
const CELL_PADDING = 4;
const LIST_INDENT = 16;

/** Flattens inline tokens into text pieces with style flags. */
function inlineSegments(tokens = [], style = {}) {
  const out = [];
  for (const t of tokens) {
    switch (t.type) {
      case 'strong':
        out.push(...inlineSegments(t.tokens, { ...style, bold: true }));
        break;
      case 'em':
        out.push(...inlineSegments(t.tokens, { ...style, italic: true }));
        break;
      case 'del':
        out.push(...inlineSegments(t.tokens, { ...style, strike: true }));
        break;
      case 'link':
        out.push(...inlineSegments(t.tokens, { ...style, link: t.href }));
        break;
      case 'codespan':
        out.push({ ...style, text: decodeEntities(t.text), code: true });
        break;
      case 'br':
        out.push({ ...style, text: '\n' });
        break;
      case 'image':
        out.push({ ...style, text: t.text || t.href, link: t.href });
        break;
      case 'text':
        if (t.tokens?.length) out.push(...inlineSegments(t.tokens, style));
        else out.push({ ...style, text: decodeEntities(t.text) });
        break;
      default: // escape, html, anything else: show its text
        out.push({ ...style, text: decodeEntities(t.text ?? t.raw ?? '') });
    }
  }
  return out;
}

/** marked escapes &, <, >, " in text tokens – the PDF needs the plain characters. */
function decodeEntities(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

const plainText = (segments) => segments.map((s) => s.text).join('');

function fontFor(seg, base = {}) {
  const bold = seg.bold || base.bold;
  const italic = seg.italic || base.italic;
  if (bold && italic) return 'boldItalic';
  if (bold) return 'bold';
  if (italic) return 'italic';
  return 'regular';
}

/** Writes styled pieces as one flowing paragraph starting at (x, doc.y). */
function writeSegments(doc, segments, options) {
  // pdfkit drops line breaks inside "continued" text → write every line on its own
  const lines = [[]];
  for (const seg of segments) {
    const pieces = seg.text.split('\n');
    pieces.forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece !== '') lines.at(-1).push({ ...seg, text: piece });
    });
  }
  for (const line of lines) {
    if (line.length) writeLine(doc, line, options);
    else doc.text(' ', options.x, doc.y, { width: options.width, lineGap: LINE_GAP }); // empty line
  }
}

function writeLine(doc, parts, { x, width, size = FONT_SIZE, color, linkColor, base = {}, align = 'left' }) {
  parts.forEach((seg, i) => {
    doc
      .font(fontFor(seg, base))
      .fontSize(seg.code ? size * 0.95 : size)
      .fillColor(seg.link ? linkColor : color);
    const options = {
      continued: i < parts.length - 1,
      link: seg.link ?? null,
      underline: Boolean(seg.link),
      strike: Boolean(seg.strike),
      lineGap: LINE_GAP,
      align,
    };
    if (i === 0) doc.text(seg.text, x, doc.y, { ...options, width });
    else doc.text(seg.text, options);
  });
}

function ensureSpace(doc, needed, bottom) {
  if (doc.y + needed > bottom) doc.addPage();
}

// ---- Tables ----

function columnWidths(doc, table, width) {
  const count = table.header.length;
  const natural = Array.from({ length: count }, (_, c) => {
    const cells = [table.header[c], ...table.rows.map((r) => r[c])].filter(Boolean);
    return Math.max(
      ...cells.map((cell, i) => {
        doc.font(i === 0 ? 'bold' : 'regular').fontSize(FONT_SIZE - 0.5);
        return doc.widthOfString(plainText(inlineSegments(cell.tokens))) + 2 * CELL_PADDING + 1;
      }),
      28,
    );
  });
  const total = natural.reduce((a, b) => a + b, 0);
  if (total <= width) return natural;
  // Too wide: shrink the wide columns, keep narrow ones readable
  const minWidth = Math.min(60, width / count);
  let widths = natural.map((w) => Math.max(minWidth, (w / total) * width));
  const scale = width / widths.reduce((a, b) => a + b, 0);
  widths = widths.map((w) => w * scale);
  return widths;
}

function cellHeight(doc, cell, w, bold) {
  doc.font(bold ? 'bold' : 'regular').fontSize(FONT_SIZE - 0.5);
  const text = plainText(inlineSegments(cell.tokens)) || ' ';
  return doc.heightOfString(text, { width: w - 2 * CELL_PADDING, lineGap: 1 }) + 2 * CELL_PADDING;
}

function drawRow(doc, cells, widths, { x, y, header, colors, align, shade }) {
  const height = Math.max(...cells.map((cell, c) => cellHeight(doc, cell, widths[c], header)));
  let cx = x;
  cells.forEach((cell, c) => {
    const w = widths[c];
    if (header) doc.rect(cx, y, w, height).fill(colors.headerFill);
    else if (shade) doc.rect(cx, y, w, height).fill(colors.stripe);
    doc.rect(cx, y, w, height).lineWidth(0.6).strokeColor(colors.border).stroke();
    doc.y = y + CELL_PADDING;
    writeSegments(doc, inlineSegments(cell.tokens), {
      x: cx + CELL_PADDING,
      width: w - 2 * CELL_PADDING,
      size: FONT_SIZE - 0.5,
      color: header ? colors.headerText : colors.text,
      linkColor: colors.link,
      base: { bold: header },
      align: align[c] === 'center' || align[c] === 'right' ? align[c] : 'left',
    });
    cx += w;
  });
  return height;
}

function renderTable(doc, table, { x, width, bottom, top, colors }) {
  const widths = columnWidths(doc, table, width);
  const header = table.header;
  const headerHeight = () => Math.max(...header.map((cell, c) => cellHeight(doc, cell, widths[c], true)));
  const firstRow = table.rows[0];
  const firstRowHeight = firstRow ? Math.max(...firstRow.map((cell, c) => cellHeight(doc, cell, widths[c], false))) : 0;
  ensureSpace(doc, headerHeight() + firstRowHeight, bottom);

  let y = doc.y;
  y += drawRow(doc, header, widths, { x, y, header: true, colors, align: table.align });
  table.rows.forEach((row, i) => {
    const h = Math.max(...row.map((cell, c) => cellHeight(doc, cell, widths[c], false)));
    if (y + h > bottom) {
      doc.addPage();
      y = top;
      y += drawRow(doc, header, widths, { x, y, header: true, colors, align: table.align }); // repeat header
    }
    y += drawRow(doc, row, widths, { x, y, header: false, colors, align: table.align, shade: i % 2 === 1 });
  });
  doc.y = y;
}

// ---- Blocks ----

function renderBlocks(doc, tokens, ctx) {
  const { x, width, colors, bottom } = ctx;
  const gap = () => doc.moveDown(0.45);
  tokens.forEach((t, index) => {
    const notFirst = index > 0;
    switch (t.type) {
      case 'space':
        break;
      case 'paragraph':
      case 'text': {
        if (notFirst && t.type === 'paragraph') gap();
        const segments = t.tokens ? inlineSegments(t.tokens) : [{ text: decodeEntities(t.text) }];
        writeSegments(doc, segments, {
          x,
          width,
          color: ctx.color ?? colors.text,
          linkColor: colors.link,
          base: ctx.base,
        });
        break;
      }
      case 'heading': {
        if (notFirst) doc.moveDown(0.6);
        ensureSpace(doc, 40, bottom);
        const size = t.depth <= 1 ? 14 : t.depth === 2 ? 12.5 : 11.5;
        writeSegments(doc, inlineSegments(t.tokens), {
          x,
          width,
          size,
          color: colors.text,
          linkColor: colors.link,
          base: { bold: true },
        });
        doc.moveDown(0.15);
        break;
      }
      case 'list': {
        if (notFirst) gap();
        const start = Number(t.start) || 1;
        t.items.forEach((item, i) => {
          ensureSpace(doc, 16, bottom);
          const marker = t.ordered ? `${start + i}.` : item.task ? (item.checked ? '[x]' : '[ ]') : '•';
          const y = doc.y;
          doc
            .font('regular')
            .fontSize(FONT_SIZE)
            .fillColor(colors.muted)
            .text(marker, x, y, { width: LIST_INDENT + 4, lineBreak: false });
          doc.y = y;
          renderBlocks(doc, item.tokens, {
            ...ctx,
            x: x + LIST_INDENT + (t.ordered ? 4 : 0),
            width: width - LIST_INDENT - (t.ordered ? 4 : 0),
          });
          doc.moveDown(0.15);
        });
        break;
      }
      case 'table':
        if (notFirst) gap();
        renderTable(doc, t, ctx);
        doc.moveDown(0.3);
        break;
      case 'blockquote': {
        if (notFirst) gap();
        const startPage = doc.bufferedPageRange().count;
        const y0 = doc.y;
        renderBlocks(doc, t.tokens, { ...ctx, x: x + 12, width: width - 12, color: colors.muted });
        if (doc.bufferedPageRange().count === startPage) {
          doc
            .moveTo(x + 2, y0)
            .lineTo(x + 2, doc.y)
            .lineWidth(2)
            .strokeColor(colors.border)
            .stroke();
        }
        break;
      }
      case 'code': {
        if (notFirst) gap();
        doc
          .font('regular')
          .fontSize(FONT_SIZE - 1)
          .fillColor(colors.text)
          .text(t.text, x + 8, doc.y, { width: width - 16, lineGap: 1.5 });
        break;
      }
      case 'hr': {
        gap();
        doc
          .moveTo(x, doc.y)
          .lineTo(x + width, doc.y)
          .lineWidth(0.75)
          .strokeColor(colors.border)
          .stroke();
        doc.moveDown(0.5);
        break;
      }
      default: // html and unknown blocks: as plain text
        if (notFirst) gap();
        doc
          .font('regular')
          .fontSize(FONT_SIZE)
          .fillColor(colors.text)
          .text(decodeEntities(t.text ?? t.raw ?? ''), x, doc.y, { width, lineGap: LINE_GAP });
    }
  });
}

/**
 * Writes `text` (Markdown) at (x, doc.y). ctx: { x, width, top, bottom, colors }
 * colors: { text, muted, link, border, headerFill, headerText, stripe }
 */
export function renderMarkdown(doc, text, ctx) {
  const tokens = markdownTokens(text);
  if (!tokens.some((t) => t.type !== 'space')) {
    doc.font('regular').fontSize(FONT_SIZE).fillColor(ctx.colors.text).text('–', ctx.x, doc.y, { width: ctx.width });
    return;
  }
  renderBlocks(doc, tokens, ctx);
}
