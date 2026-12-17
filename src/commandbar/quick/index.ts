import { evaluate } from './expr'
import { dateTime } from './datetime'
import { emoji } from './emoji'
import { tools } from './tools'
import { convertUnits } from './units'
import { vat } from './vat'
import { fmt, type QuickCtx, type QuickResult } from './types'

export { needsClipboard } from './tools'
export { emojiQuery, emojiReady, loadEmoji } from './emoji'
export type { QuickCtx, QuickResult } from './types'

/**
 * Instant results for the typed query: emoji, tools, VAT, date/time, conversions and calculator.
 * The first module that returns something wins (the order follows how unambiguous the input is).
 */
export function quickResults(raw: string, ctx: QuickCtx): QuickResult[] {
  const q = raw.trim()
  if (!q || q.startsWith('@')) return []

  for (const fn of [emoji, tools, vat, dateTime, convertUnits]) {
    const r = fn(q, ctx)
    if (r.length) return r
  }

  const v = evaluate(q)
  if (v !== null) {
    return [
      {
        title: `= ${fmt(v, ctx.locale)}`,
        subtitle: q,
        copy: fmt(v, ctx.locale, false),
      },
    ]
  }
  return []
}
