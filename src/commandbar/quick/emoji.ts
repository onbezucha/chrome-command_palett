import { norm, type QuickCtx, type QuickResult } from './types'

/**
 * Emoji search: `:smile`, `:úsměv`, `emoji srdce`. Own compact set of common emoji
 * (no dependency) in `emojiData.ts`. Until `loadEmoji()` finishes, the search returns nothing.
 */
let data: string | null = null
let loading: Promise<void> | null = null

/** Whether the emoji data is loaded (it is a separate chunk to keep the overlay small). */
export const emojiReady = (): boolean => data !== null

/** Loads the emoji data chunk; resolves immediately when it is already loaded. */
export function loadEmoji(): Promise<void> {
  loading ??= import('./emojiData').then(
    (m) => {
      data = m.RAW
    },
    (err: unknown) => {
      loading = null // allow a retry on the next query
      throw err
    },
  )
  return loading
}

interface Entry {
  emoji: string
  cs: string[]
  en: string[]
}

let cache: Entry[] | null = null

function entries(): Entry[] {
  if (cache) return cache
  if (data === null) return []
  const list: Entry[] = data
    .trim()
    .split('\n')
    .map((line) => {
      const [emoji = '', cs = '', en = ''] = line.split('|')
      return { emoji, cs: cs.split(','), en: en.split(',') }
    })
  cache = list
  return list
}

/** Query after the `:` or `emoji ` prefix; `null` if it is not about emoji. */
export function emojiQuery(raw: string): string | null {
  const m = /^(?::\s*|emoji(?:\s+|$))(.*)$/i.exec(raw.trim())
  return m ? (m[1] ?? '') : null
}

/** Match score (lower is better), or `null` when nothing matches. */
function score(words: string[], tokens: string[]): number | null {
  let total = 0
  for (const t of tokens) {
    let best: number | null = null
    words.forEach((w, i) => {
      // a keyword may have several words ("usmívat se"); a prefix of any word is enough
      const parts = w.split(' ')
      let s: number | null = null
      if (w === t) s = 0
      else if (w.startsWith(t)) s = 1
      else if (parts.some((p) => p.startsWith(t))) s = 2
      else if (t.length >= 3 && w.includes(t)) s = 4
      if (s !== null) {
        s += Math.min(i, 3) * 0.1
        if (best === null || s < best) best = s
      }
    })
    if (best === null) return null
    total += best
  }
  return total
}

export function emojiSearch(query: string, limit = 8): Entry[] {
  const tokens = norm(query).split(' ').filter(Boolean)
  const all = entries()
  if (!tokens.length) return all.slice(0, limit)
  const scored: { e: Entry; s: number; i: number }[] = []
  all.forEach((e, i) => {
    const s = score([...e.cs, ...e.en].map(norm), tokens)
    if (s !== null) scored.push({ e, s, i })
  })
  scored.sort((a, b) => a.s - b.s || a.i - b.i)
  return scored.slice(0, limit).map((x) => x.e)
}

export function emoji(raw: string, ctx: QuickCtx): QuickResult[] {
  const q = emojiQuery(raw)
  if (q === null) return []
  const cs = ctx.locale.toLowerCase().startsWith('cs')
  return emojiSearch(q).map((e) => {
    const name = (cs ? e.cs[0] : e.en[0]) || e.en[0]
    return {
      title: `${e.emoji}  ${name}`,
      subtitle: (cs ? e.en : e.cs).slice(0, 3).join(', '),
      copy: e.emoji,
    }
  })
}
