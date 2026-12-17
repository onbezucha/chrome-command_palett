/** Types shared between extension contexts (service worker, overlay, popup). */

import type { Settings } from './settings'

/** `calc` = instant results (calculations, conversions, tools); not part of search or filters. */
export type ResultKind =
  'tab' | 'group' | 'window' | 'bookmark' | 'history' | 'closed' | 'action' | 'calc'
export type ResultFilter = Exclude<ResultKind, 'calc'>

export type ActionId =
  | 'new-tab'
  | 'copy-url'
  | 'copy-all-urls'
  | 'close-others'
  | 'close-duplicates'
  | 'to-new-window'
  | 'open-settings'
  | 'new-group'
  | 'add-to-group'
  | 'ungroup-tab'
  | 'collapse-groups'
  | 'reopen-window'
  | 'sort-tabs'
  | 'discard-inactive'

/** Actions on one tab (Alt+W/P/D/M/N on the selected row). */
export type TabAction = 'close' | 'pin' | 'duplicate' | 'mute' | 'new-window'

/** Actions on a tab group row (Alt+C collapse/expand, Alt+U ungroup). */
export type GroupAction = 'collapse' | 'ungroup'

/** What Enter does on a `calc` row (without `run`, `copy` is copied). */
export type RunSpec =
  | { type: 'timer'; ms: number; label: string }
  | { type: 'cancel-timer'; id: string }
  | { type: 'color-pick' }
  | { type: 'open-url'; url: string }

export interface ResultItem {
  id: string
  kind: ResultKind
  title: string
  url?: string
  subtitle?: string
  /** ms since epoch; tab.lastAccessed, history.lastVisitTime or close time */
  lastUsed?: number
  /** visit count (history), used for frecency */
  visits?: number
  tabId?: number
  windowId?: number
  /** session id for restoring a recently closed tab */
  sessionId?: string
  actionId?: ActionId
  /** tab group (`group` rows and the `add-to-group` command) */
  groupId?: number
  /** tab group colour (`chrome.tabGroups.Color`) */
  color?: string
  collapsed?: boolean
  keywords?: string[]
  audible?: boolean
  muted?: boolean
  discarded?: boolean
  pinned?: boolean
  /** `calc`: text copied on Enter */
  copy?: string
  run?: RunSpec
}

export interface TimerInfo {
  id: string
  /** ms since epoch when the timer fires */
  at: number
  label: string
}

export interface IndexData {
  items: ResultItem[]
  settings: Settings
  /** CZK rates per 1 unit (static or from CNB) and their label */
  rates: Record<string, number>
  rateNote: string
  timers: TimerInfo[]
  /** URL of the active tab in the window the Command Bar was opened from */
  activeUrl?: string
  /** Time the shortcut was pressed (ms), for measuring shortcut → render */
  invokedAt?: number
}
