export const MAX_LINKS = 20;
export const MAX_URL_LENGTH = 2000;
export const MAX_LINK_LABEL_LENGTH = 150;

/** "www.beispiel.at" → "https://www.beispiel.at/"; null for anything that is not an http(s) address. */
export function normalizeUrl(input: unknown): string | null {
  const text = String(input ?? '').replace(/\s+/g, '');
  if (!text || text.length > MAX_URL_LENGTH) return null;
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const validHost = url.hostname.includes('.') || url.hostname === 'localhost';
  if (!['http:', 'https:'].includes(url.protocol) || !validHost || url.username || url.password) return null;
  return url.href;
}
