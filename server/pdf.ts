// PDF text via unpdf (pdf.js in plain JavaScript). Only PDFs with a text layer yield text –
// scanned PDFs are images and can only be found via title, tags and description.

import { extractText } from 'unpdf';
import { UserError } from './errors.ts';
import type { PdfNote } from '#shared/errors.ts';

const MAX_TEXT_CHARS = 2_000_000;

export const isPdf = (buffer: Buffer | null | undefined): boolean => {
  return buffer != null && buffer.subarray(0, 1024).includes('%PDF-');
};

export const readPdfText = async (buffer: Buffer): Promise<{ text: string; pages: number; note: PdfNote }> => {
  let result;
  try {
    result = await extractText(new Uint8Array(buffer), { mergePages: false });
  } catch (err) {
    if (err instanceof Error && err.name === 'PasswordException') {
      return { text: '', pages: 0, note: 'encrypted' };
    }
    throw new UserError('upload.pdfUnreadable');
  }

  const text = result.text
    .map((page) => page.replace(/[ \t]+\n/g, '\n').trim())
    .filter(Boolean)
    .join('\n\n')
    .slice(0, MAX_TEXT_CHARS);
  return {
    text,
    pages: result.totalPages,
    note: text ? '' : 'noText',
  };
};
