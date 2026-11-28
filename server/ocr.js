// Text recognition with tesseract.js (WebAssembly, no GPU); German language data ships locally
// with @tesseract.js-data/deu. One worker stays alive (startup takes 1–2 s), jobs run one by one.

import path from 'node:path';
import { createRequire } from 'node:module';
import { createWorker, OEM } from 'tesseract.js';

const require = createRequire(import.meta.url);
// The more accurate LSTM model (tesseract.js default)
const LANG_PATH = path.join(path.dirname(require.resolve('@tesseract.js-data/deu')), '4.0.0_best_int');

let workerPromise = null;
let queue = Promise.resolve();

function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker('deu', OEM.LSTM_ONLY, {
      langPath: LANG_PATH,
      gzip: true,
      cacheMethod: 'none', // the data is local anyway, don't cache it in the project folder
    }).catch((err) => {
      workerPromise = null; // retry on the next call
      throw err;
    });
  }
  return workerPromise;
}

export function warmUpOcr() {
  return getWorker();
}

/** confidence (0–100) is Tesseract's own certainty; very low for handwriting. */
export function recognizeText(imageBuffer) {
  const job = queue.then(async () => {
    const worker = await getWorker();
    const { data } = await worker.recognize(imageBuffer);
    return { text: cleanText(data.text), confidence: Math.round(data.confidence) };
  });
  // A failed job must not block the queue.
  queue = job.catch(() => {});
  return job;
}

export async function stopOcr() {
  if (workerPromise) await (await workerPromise).terminate();
}

export function cleanText(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** First line with ≥ 3 letters that is mostly letters/digits (OCR often yields "| ~ —" from frames). */
export function suggestTitle(text) {
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/\s+/g, ' ');
    const letters = (line.match(/\p{L}/gu) ?? []).length;
    const alnum = (line.match(/[\p{L}\p{N}]/gu) ?? []).length;
    const nonEmpty = line.replace(/ /g, '').length;
    if (letters >= 3 && alnum / nonEmpty >= 0.6) {
      return line.length > 80 ? `${line.slice(0, 79)}…` : line;
    }
  }
  return '';
}
