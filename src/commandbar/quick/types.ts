import type { RunSpec, TimerInfo } from '../../shared/types'

export interface QuickResult {
  title: string
  subtitle?: string
  /** what is copied on Enter (without `run`) */
  copy?: string
  run?: RunSpec
}

/** Inputs of all "quick" modules; pure functions, so they can be tested without Chrome. */
export interface QuickCtx {
  now: Date
  /** e.g. `cs-CZ`, `en-US` */
  locale: string
  /** message translation (`chrome.i18n.getMessage`) */
  t: (key: string, ...subs: string[]) => string
  vatRate: number
  baseCurrency: string
  /** CZK per 1 unit of currency */
  rates: Record<string, number>
  rateNote: string
  /** clipboard content, if it was read */
  clipboard?: string | null
  timers: TimerInfo[]
}

export const norm = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')

/** Number for display (max 8 significant digits) or for the clipboard (no thousands separators). */
export function fmt(v: number, locale: string, grouping = true): string {
  if (!Number.isFinite(v)) return String(v)
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: Math.abs(v) >= 1000 ? 2 : 6,
    useGrouping: grouping,
  }).format(v)
}
