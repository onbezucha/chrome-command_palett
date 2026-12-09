/**
 * Porovnání URL pro hledání duplicit: bez koncového lomítka. `#hash` se zachovává,
 * protože u SPA (Gmail `#inbox` × `#sent`) určuje, o jakou stránku jde.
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

/** Schémata, která smí Command Bar otevřít (bez `javascript:`, `data:`, `blob:` apod.). */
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
