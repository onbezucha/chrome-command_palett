import { stripDiacritics } from './prefix'

export interface Part {
  text: string
  hit: boolean
}

/** Znak bez diakritiky a velikosti písmen; vždy jeden znak, aby seděly indexy v původním textu. */
function fold(ch: string): string {
  const f = stripDiacritics(ch).toLowerCase()
  return f.length === 1 ? f : ch.toLowerCase().slice(0, 1) || ch
}

/**
 * Rozdělí text na části a označí výskyty slov z dotazu (bez ohledu na diakritiku a velikost písmen).
 * Sousední a překrývající se shody se spojí.
 */
export function splitMatches(text: string, query: string): Part[] {
  const tokens = query.split(/\s+/).filter(Boolean)
  if (!tokens.length || !text) return [{ text, hit: false }]
  const chars = [...text]
  const folded = chars.map(fold).join('')
  // `[...text]` kvůli kódovým bodům mimo BMP; `folded` je pak stejně dlouhé pole znaků
  const foldedChars = [...folded]
  const hit = new Array<boolean>(chars.length).fill(false)
  for (const tok of tokens) {
    const needle = [...tok].map(fold)
    if (!needle.length) continue
    for (let i = 0; i + needle.length <= foldedChars.length; i++) {
      if (needle.every((c, k) => foldedChars[i + k] === c)) {
        for (let k = 0; k < needle.length; k++) hit[i + k] = true
      }
    }
  }
  const parts: Part[] = []
  chars.forEach((ch, i) => {
    const last = parts[parts.length - 1]
    if (last && last.hit === hit[i]) last.text += ch
    else parts.push({ text: ch, hit: hit[i] ?? false })
  })
  return parts
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86_400_000],
  ['month', 30 * 86_400_000],
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
]

/** „před 3 hodinami“ / „3 hours ago“; do minuty vrací `justNow` (jinak by to bylo „tuto minutu“). */
export function relativeTime(ts: number, now: number, locale: string, justNow = ''): string {
  const diff = ts - now
  if (justNow && Math.abs(diff) < 60_000) return justNow
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit)
  }
  return rtf.format(0, 'minute')
}
