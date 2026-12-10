// Renders the Markdown of an entry's text field into a pdfkit document, with the same parser
// configuration as the browser (shared/markdown.ts).

import type { MarkedToken, Token, Tokens } from 'marked';
import { markdownTokens } from '#shared/markdown.ts';

type Doc = PDFKit.PDFDocument;

export interface PdfColors {
  text: string;
  muted: string;
  link: string;
  border: string;
  headerFill: string;
  headerText: string;
  stripe: string;
}

export interface RenderContext {
  x: number;
  width: number;
  top: number;
  bottom: number;
  colors: PdfColors;
  color?: string;
  base?: Style;
}

interface Style {
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
  link?: string;
}

type Segment = Style & { text: string };

interface LineOptions {
  x: number;
  width: number;
  size?: number;
  color: string;
  linkColor: string;
  base?: Style;
  align?: 'left' | 'center' | 'right';
}

// Fallback for tokens without their own case: their text, else the source
const textOf = (t: Token): string => ('text' in t && typeof t.text === 'string' ? t.text : t.raw);

const FONT_SIZE = 10.5;
const LINE_GAP = 2.5;
const CELL_PADDING = 4;
const LIST_INDENT = 16;

const inlineSegments = (tokens: Token[] = [], style: Style = {}): Segment[] => {
  const out: Segment[] = [];
  for (const token of tokens) {
    const t = token as MarkedToken;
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
      default:
        out.push({ ...style, text: decodeEntities(textOf(t)) });
    }
  }
  return out;
};

const decodeEntities = (text: string): string => {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
};

const plainText = (segments: Segment[]) => segments.map((s) => s.text).join('');

const fontFor = (seg: Style, base: Style = {}): string => {
  const bold = seg.bold || base.bold;
  const italic = seg.italic || base.italic;
  if (bold && italic) return 'boldItalic';
  if (bold) return 'bold';
  if (italic) return 'italic';
  return 'regular';
};

const writeSegments = (doc: Doc, segments: Segment[], options: LineOptions) => {
  // pdfkit drops line breaks inside "continued" text → write every line on its own
  const lines: Segment[][] = [[]];
  for (const seg of segments) {
    const pieces = seg.text.split('\n');
    pieces.forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece !== '') lines.at(-1)?.push({ ...seg, text: piece });
    });
  }
  for (const line of lines) {
    if (line.length) writeLine(doc, line, options);
    else doc.text(' ', options.x, doc.y, { width: options.width, lineGap: LINE_GAP });
  }
};

const writeLine = (
  doc: Doc,
  parts: Segment[],
  { x, width, size = FONT_SIZE, color, linkColor, base = {}, align = 'left' }: LineOptions,
) => {
  parts.forEach((seg, i) => {
    doc
      .font(fontFor(seg, base))
      .fontSize(seg.code ? size * 0.95 : size)
      .fillColor(seg.link ? linkColor : color);
    const options = {
      continued: i < parts.length - 1,
      link: seg.link ?? undefined,
      underline: Boolean(seg.link),
      strike: Boolean(seg.strike),
      lineGap: LINE_GAP,
      align,
    };
    if (i === 0) doc.text(seg.text, x, doc.y, { ...options, width });
    else doc.text(seg.text, options);
  });
};

const ensureSpace = (doc: Doc, needed: number, bottom: number) => {
  if (doc.y + needed > bottom) doc.addPage();
};

const columnWidths = (doc: Doc, table: Tokens.Table, width: number): number[] => {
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
};

const cellHeight = (doc: Doc, cell: Tokens.TableCell, w: number, bold: boolean): number => {
  doc.font(bold ? 'bold' : 'regular').fontSize(FONT_SIZE - 0.5);
  const text = plainText(inlineSegments(cell.tokens)) || ' ';
  return doc.heightOfString(text, { width: w - 2 * CELL_PADDING, lineGap: 1 }) + 2 * CELL_PADDING;
};

interface RowOptions {
  x: number;
  y: number;
  header: boolean;
  colors: PdfColors;
  align: Tokens.Table['align'];
  shade?: boolean;
}

const drawRow = (
  doc: Doc,
  cells: Tokens.TableCell[],
  widths: number[],
  { x, y, header, colors, align, shade }: RowOptions,
) => {
  const height = Math.max(...cells.map((cell, c) => cellHeight(doc, cell, widths[c] ?? 0, header)));
  let cx = x;
  cells.forEach((cell, c) => {
    const w = widths[c] ?? 0;
    const cellAlign = align[c];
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
      align: cellAlign === 'center' || cellAlign === 'right' ? cellAlign : 'left',
    });
    cx += w;
  });
  return height;
};

const renderTable = (doc: Doc, table: Tokens.Table, { x, width, bottom, top, colors }: RenderContext) => {
  const widths = columnWidths(doc, table, width);
  const header = table.header;
  const headerHeight = () => Math.max(...header.map((cell, c) => cellHeight(doc, cell, widths[c] ?? 0, true)));
  const firstRow = table.rows[0];
  const firstRowHeight = firstRow
    ? Math.max(...firstRow.map((cell, c) => cellHeight(doc, cell, widths[c] ?? 0, false)))
    : 0;
  ensureSpace(doc, headerHeight() + firstRowHeight, bottom);

  let y = doc.y;
  y += drawRow(doc, header, widths, { x, y, header: true, colors, align: table.align });
  table.rows.forEach((row, i) => {
    const h = Math.max(...row.map((cell, c) => cellHeight(doc, cell, widths[c] ?? 0, false)));
    if (y + h > bottom) {
      doc.addPage();
      y = top;
      y += drawRow(doc, header, widths, { x, y, header: true, colors, align: table.align });
    }
    y += drawRow(doc, row, widths, { x, y, header: false, colors, align: table.align, shade: i % 2 === 1 });
  });
  doc.y = y;
};

const renderBlocks = (doc: Doc, tokens: Token[], ctx: RenderContext) => {
  const { x, width, colors, bottom } = ctx;
  const gap = () => doc.moveDown(0.45);
  tokens.forEach((token, index) => {
    const t = token as MarkedToken;
    const notFirst = index > 0;
    switch (t.type) {
      case 'space':
        break;
      case 'paragraph':
      case 'text': {
        if (notFirst && t.type === 'paragraph') gap();
        const segments: Segment[] = t.tokens ? inlineSegments(t.tokens) : [{ text: decodeEntities(t.text) }];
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
      default:
        if (notFirst) gap();
        doc
          .font('regular')
          .fontSize(FONT_SIZE)
          .fillColor(colors.text)
          .text(decodeEntities(textOf(t)), x, doc.y, { width, lineGap: LINE_GAP });
    }
  });
};

// ctx: { x, width, top, bottom, colors }
export const renderMarkdown = (doc: Doc, text: string, ctx: RenderContext) => {
  const tokens = markdownTokens(text);
  if (!tokens.some((t) => t.type !== 'space')) {
    doc.font('regular').fontSize(FONT_SIZE).fillColor(ctx.colors.text).text('–', ctx.x, doc.y, { width: ctx.width });
    return;
  }
  renderBlocks(doc, tokens, ctx);
};
