import type { TabAction } from '../shared/types'
import { normalizeUrl } from '../shared/url'

interface TabLike {
  id?: number
  url?: string
  active?: boolean
  pinned?: boolean
}

/**
 * IDs of tabs that duplicate another tab (same URL without #hash).
 * The active or pinned tab is kept, otherwise the first one in order.
 */
export function findDuplicateTabIds(tabs: TabLike[]): number[] {
  const groups = new Map<string, TabLike[]>()
  for (const tab of tabs) {
    if (tab.id === undefined || !tab.url) continue
    const key = normalizeUrl(tab.url)
    groups.set(key, [...(groups.get(key) ?? []), tab])
  }
  const out: number[] = []
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const keep = group.find((t) => t.active) ?? group.find((t) => t.pinned) ?? group[0]
    for (const t of group) if (t !== keep && t.id !== undefined) out.push(t.id)
  }
  return out
}

/** IDs of the window's tabs closed by "Close others" (all except `keepId` and pinned tabs). */
export function otherTabIds(tabs: TabLike[], keepId: number): number[] {
  return tabs
    .filter((t) => t.id !== undefined && t.id !== keepId && !t.pinned)
    .map((t) => t.id as number)
}

export async function runTabAction(action: TabAction, tabId: number): Promise<void> {
  switch (action) {
    case 'close':
      await chrome.tabs.remove(tabId)
      return
    case 'pin': {
      const tab = await chrome.tabs.get(tabId)
      await chrome.tabs.update(tabId, { pinned: !tab.pinned })
      return
    }
    case 'duplicate':
      await chrome.tabs.duplicate(tabId)
      return
    case 'mute': {
      const tab = await chrome.tabs.get(tabId)
      await chrome.tabs.update(tabId, { muted: !tab.mutedInfo?.muted })
      return
    }
    case 'new-window':
      await chrome.windows.create({ tabId, focused: true })
      return
  }
}

interface SortableTab extends TabLike {
  groupId?: number
}

function sortKey(url?: string): string {
  try {
    const u = new URL(url ?? '')
    // example.com before sub.example.com, both grouped under the registrable part
    const parts = u.hostname.replace(/^www\./, '').split('.')
    return `${parts.slice(-2).join('.')} ${parts.slice(0, -2).reverse().join('.')} ${u.pathname}`
  } catch {
    return `~${url ?? ''}`
  }
}

/**
 * Tab ids in the new order for "Sort tabs by domain". Only tabs that are neither pinned nor
 * in a group are sorted, so pinned tabs and groups stay where they are.
 */
export function sortByDomain(tabs: SortableTab[]): number[] {
  return tabs
    .filter((t) => t.id !== undefined && !t.pinned && (t.groupId === undefined || t.groupId < 0))
    .map((t, i) => ({ id: t.id as number, key: sortKey(t.url), i }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.i - b.i)
    .map((t) => t.id)
}

interface DiscardableTab extends TabLike {
  discarded?: boolean
  audible?: boolean
}

/** Tabs that can be discarded to free memory: not active, not playing audio, not discarded yet. */
export function discardableTabIds(tabs: DiscardableTab[]): number[] {
  return tabs
    .filter((t) => t.id !== undefined && !t.active && !t.discarded && !t.audible)
    .map((t) => t.id as number)
}
