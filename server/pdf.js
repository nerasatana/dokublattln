// PDF text via unpdf (pdf.js in plain JavaScript). Only PDFs with a text layer yield text –
// scanned PDFs are images and can only be found via title, tags and description.

import { extractText } from 'unpdf';
import { UserError } from './errors.js';

// Truncate very long documents so the search index doesn't explode.
const MAX_TEXT_CHARS = 2_000_000;

/** Magic bytes: a PDF starts (almost always right at the beginning) with "%PDF-". */
export function isPdf(buffer) {
  return Boolean(buffer) && buffer.subarray(0, 1024).includes('%PDF-');
}

/** note is set when no text was found (scan? password?). */
export async function readPdfText(buffer) {
  let result;
  try {
    result = await extractText(new Uint8Array(buffer), { mergePages: false });
  } catch (err) {
    if (err?.name === 'PasswordException') {
      return { text: '', pages: 0, note: 'Das PDF ist passwortgeschützt – sein Inhalt ist nicht durchsuchbar.' };
    }
    throw new UserError('Die Datei ist kein lesbares PDF (beschädigt?).');
  }

  const text = result.text
    .map((page) => page.replace(/[ \t]+\n/g, '\n').trim())
    .filter(Boolean)
    .join('\n\n')
    .slice(0, MAX_TEXT_CHARS);
  return {
    text,
    pages: result.totalPages,
    note: text ? '' : 'Im PDF wurde kein Text gefunden (eingescannt?) – sein Inhalt ist nicht durchsuchbar.',
  };
}
