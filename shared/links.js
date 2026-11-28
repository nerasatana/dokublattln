// Web links of an entry – rules shared by server (validation) and browser (form check).

export const MAX_LINKS = 20;
export const MAX_URL_LENGTH = 2000;
export const MAX_LINK_LABEL_LENGTH = 150;

/**
 * "www.beispiel.at" → "https://www.beispiel.at/". Returns null for anything that is not an
 * http(s) web address (javascript:, mailto:, file:, "hallo", user:password@ …).
 */
export function normalizeUrl(input) {
  const text = String(input ?? '').replace(/\s+/g, '');
  if (!text || text.length > MAX_URL_LENGTH) return null;
  let url;
  try {
    // No "scheme://" → assume https ("www.beispiel.at:8080" too; "javascript:…" then fails as an address)
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const validHost = url.hostname.includes('.') || url.hostname === 'localhost';
  if (!['http:', 'https:'].includes(url.protocol) || !validHost || url.username || url.password) return null;
  return url.href;
}
