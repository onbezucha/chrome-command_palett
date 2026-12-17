/**
 * URL comparison for finding duplicates: without the trailing slash. `#hash` is kept
 * because in SPAs (Gmail `#inbox` vs `#sent`) it decides which page it is.
 */
export function normalizeUrl(url: string): string {
  return url.replace(/\/(?=#|$)/, '')
}

const OPENABLE_SCHEMES = new Set([
  'http:',
  'https:',
  'file:',
  'ftp:',
  'chrome:',
  'chrome-extension:',
  'about:',
])

/** Schemes the Command Bar may open (no `javascript:`, `data:`, `blob:` etc.). */
export function isOpenableUrl(s: string): boolean {
  try {
    return OPENABLE_SCHEMES.has(new URL(s).protocol)
  } catch {
    return false
  }
}

export function isHttpUrl(s: string): boolean {
  return /^https?:\/\/\S+$/i.test(s.trim())
}
