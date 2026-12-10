// Text recognition with tesseract.js and local German data. One worker stays alive (startup 1–2 s),
// jobs run one by one.

import path from 'node:path';
import { createRequire } from 'node:module';
import { createWorker, OEM, type ImageLike, type Worker } from 'tesseract.js';

const require = createRequire(import.meta.url);
const LANG_PATH = path.join(path.dirname(require.resolve('@tesseract.js-data/deu')), '4.0.0_best_int');

let workerPromise: Promise<Worker> | null = null;
let queue: Promise<unknown> = Promise.resolve();

const getWorker = (): Promise<Worker> => {
  if (!workerPromise) {
    workerPromise = createWorker('deu', OEM.LSTM_ONLY, {
      langPath: LANG_PATH,
      gzip: true,
      cacheMethod: 'none', // the data is local anyway, don't cache it in the project folder
    }).catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
};

export const warmUpOcr = () => {
  return getWorker();
};

export const recognizeText = (imageBuffer: ImageLike): Promise<{ text: string; confidence: number }> => {
  const job = queue.then(async () => {
    const worker = await getWorker();
    const { data } = await worker.recognize(imageBuffer);
    return { text: cleanText(data.text), confidence: Math.round(data.confidence) };
  });
  queue = job.catch(() => {});
  return job;
};

export const stopOcr = async () => {
  if (workerPromise) await (await workerPromise).terminate();
};

const cleanText = (text: string): string => {
  return text
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

/** First line with ≥ 3 letters that is mostly letters/digits (OCR often yields "| ~ —" from frames). */
export const suggestTitle = (text: string): string => {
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
};
