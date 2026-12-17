import type { IndexData, ResultItem } from '../shared/types'
import { loadSettings, type Settings } from '../shared/settings'
import { getSession, patchSession } from './session'
import { getRates } from './rates'
import { listTimers } from './timers'
import { addToGroupActions, groupItems } from './groups'

const DAY = 86_400_000
const FRESH_MS = 5_000

const msg = (k: string) => chrome.i18n.getMessage(k) || k
const msgSub = (k: string, sub: string) => chrome.i18n.getMessage(k, [sub]) || k

function host(url?: string): string | undefined {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, '') : undefined
  } catch {
    return undefined
  }
}

/** Open tabs and tab groups (rows for both and the "add to group" commands). */
async function loadTabs(): Promise<{
  tabs: ResultItem[]
  groups: ResultItem[]
  groupActions: ResultItem[]
}> {
  const ownOrigin = chrome.runtime.getURL('')
  const [tabs, groups, windows] = await Promise.all([
    chrome.tabs.query({}),
    chrome.tabGroups.query({}),
    chrome.windows.getAll({ windowTypes: ['normal'] }),
  ])
  const groupTitle = new Map(groups.map((g) => [g.id, g.title]))
  // The window number is shown only when there are several windows.
  const windowNo = new Map(windows.map((w, i) => [w.id, i + 1]))
  const multi = windows.length > 1

  const items = tabs
    .filter((tab) => tab.id !== undefined && !tab.url?.startsWith(ownOrigin))
    .map((tab) => {
      const group =
        tab.groupId !== undefined && tab.groupId >= 0 ? groupTitle.get(tab.groupId) : undefined
      const no = windowNo.get(tab.windowId)
      const subtitle = [
        host(tab.url),
        multi && no ? msgSub('windowN', String(no)) : undefined,
        group,
      ]
        .filter(Boolean)
        .join(' · ')
      return {
        id: `tab:${tab.id}`,
        kind: 'tab' as const,
        title: tab.title || tab.url || '',
        url: tab.url,
        subtitle,
        lastUsed: tab.lastAccessed,
        tabId: tab.id,
        windowId: tab.windowId,
        audible: tab.audible,
        muted: tab.mutedInfo?.muted,
        discarded: tab.discarded,
        pinned: tab.pinned,
      }
    })
  return { tabs: items, groups: groupItems(groups, tabs), groupActions: addToGroupActions(groups) }
}

const NO_TABS = { tabs: [], groups: [], groupActions: [] }

/** Other windows (window switcher); shown only when there is more than one normal window. */
async function loadWindows(currentWindowId?: number): Promise<ResultItem[]> {
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] })
  if (windows.length < 2) return []
  const ownOrigin = chrome.runtime.getURL('')
  const out: ResultItem[] = []
  windows.forEach((w, i) => {
    if (w.id === undefined || w.id === currentWindowId) return
    const tabs = (w.tabs ?? []).filter((t) => !t.url?.startsWith(ownOrigin))
    const active = tabs.find((t) => t.active) ?? tabs[0]
    const hosts = [...new Set(tabs.map((t) => host(t.url)).filter((h): h is string => !!h))]
    const no = String(i + 1)
    out.push({
      id: `win:${w.id}`,
      kind: 'window',
      title: `${msgSub('windowTitle', no)} – ${active?.title || active?.url || ''}`,
      subtitle: msgSub('windowTabs', String(tabs.length)),
      lastUsed: Math.max(0, ...tabs.map((t) => t.lastAccessed ?? 0)) || undefined,
      windowId: w.id,
      keywords: [...hosts, ...tabs.map((t) => t.title ?? '')].filter(Boolean),
    })
  })
  return out
}

/** Recently closed tabs (and tabs from closed windows). Read live, they change quickly. */
async function loadClosed(): Promise<ResultItem[]> {
  const sessions = await chrome.sessions.getRecentlyClosed({ maxResults: 10 })
  const out: ResultItem[] = []
  const add = (tab: chrome.tabs.Tab | undefined, lastModified: number) => {
    if (!tab?.sessionId || !tab.url) return
    out.push({
      id: `closed:${tab.sessionId}`,
      kind: 'closed',
      title: tab.title || tab.url,
      url: tab.url,
      subtitle: host(tab.url),
      lastUsed: lastModified * 1000,
      sessionId: tab.sessionId,
    })
  }
  for (const s of sessions) {
    if (s.tab) add(s.tab, s.lastModified)
    else s.window?.tabs?.slice(0, 3).forEach((t) => add(t, s.lastModified))
  }
  return out
}

async function loadBookmarks(): Promise<ResultItem[]> {
  const tree = await chrome.bookmarks.getTree()
  const out: ResultItem[] = []
  const walk = (nodes: chrome.bookmarks.BookmarkTreeNode[], path: string[]) => {
    for (const n of nodes) {
      if (n.url) {
        out.push({
          id: `bm:${n.id}`,
          kind: 'bookmark',
          title: n.title || n.url,
          url: n.url,
          subtitle: path.join(' / ') || host(n.url),
        })
      } else if (n.children) {
        walk(n.children, n.title ? [...path, n.title] : path)
      }
    }
  }
  walk(tree, [])
  return out
}

async function loadHistory(settings: Settings): Promise<ResultItem[]> {
  const rows = await chrome.history.search({
    text: '',
    startTime: Date.now() - settings.historyDays * DAY,
    maxResults: settings.historyMax,
  })
  return rows
    .filter((r) => r.url)
    .map((r) => ({
      id: `h:${r.id}`,
      kind: 'history' as const,
      title: r.title || r.url || '',
      url: r.url,
      subtitle: host(r.url),
      lastUsed: r.lastVisitTime,
      visits: r.visitCount,
    }))
}

/** Cache key: changing the history settings invalidates it. */
const cacheKey = (s: Settings) => `${s.historyDays}:${s.historyMax}`

async function refreshCache(settings: Settings) {
  const [bookmarks, history] = await Promise.all([loadBookmarks(), loadHistory(settings)])
  const cache = { at: Date.now(), key: cacheKey(settings), bookmarks, history }
  try {
    await patchSession({ cache })
  } catch (err) {
    // e.g. storage.session quota exceeded: the index works without the stored cache too
    console.debug('[command-palette] failed to store the cache', err)
  }
  return cache
}

/** Warm up the cache when the browser/worker starts so the first open does not wait. */
export async function warmCache(): Promise<void> {
  try {
    await refreshCache(await loadSettings())
  } catch (err) {
    console.debug('[command-palette] cache warm-up failed', err)
  }
}

function buildActions(): ResultItem[] {
  const actions: ResultItem[] = [
    {
      id: 'a:new-tab',
      kind: 'action',
      title: msg('actNewTab'),
      actionId: 'new-tab',
      keywords: ['new tab', 'nový'],
    },
    {
      id: 'a:copy-url',
      kind: 'action',
      title: msg('actCopyUrl'),
      actionId: 'copy-url',
      keywords: ['copy url', 'kopírovat', 'odkaz'],
    },
    {
      id: 'a:close-others',
      kind: 'action',
      title: msg('actCloseOthers'),
      actionId: 'close-others',
      keywords: ['close other tabs', 'zavřít ostatní'],
    },
    {
      id: 'a:close-duplicates',
      kind: 'action',
      title: msg('actCloseDuplicates'),
      actionId: 'close-duplicates',
      keywords: ['close duplicate tabs', 'duplicity', 'duplicitní'],
    },
    {
      id: 'a:to-new-window',
      kind: 'action',
      title: msg('actToNewWindow'),
      actionId: 'to-new-window',
      keywords: ['move to new window', 'nové okno', 'oddělit'],
    },
    {
      id: 'a:copy-all-urls',
      kind: 'action',
      title: msg('actCopyAllUrls'),
      actionId: 'copy-all-urls',
      keywords: ['copy all urls', 'copy links', 'kopírovat všechny odkazy', 'adresy'],
    },
    {
      id: 'a:reopen-window',
      kind: 'action',
      title: msg('actReopenWindow'),
      actionId: 'reopen-window',
      keywords: ['reopen closed window', 'restore window', 'obnovit okno', 'zavřené okno'],
    },
    {
      id: 'a:sort-tabs',
      kind: 'action',
      title: msg('actSortTabs'),
      actionId: 'sort-tabs',
      keywords: ['sort tabs by domain', 'seřadit panely', 'řadit podle domény'],
    },
    {
      id: 'a:discard-inactive',
      kind: 'action',
      title: msg('actDiscardInactive'),
      actionId: 'discard-inactive',
      keywords: ['discard inactive tabs', 'free memory', 'sleep tabs', 'uspat panely', 'paměť'],
    },
    {
      id: 'a:new-group',
      kind: 'action',
      title: msg('actNewGroup'),
      actionId: 'new-group',
      keywords: ['new tab group', 'group tab', 'nová skupina', 'seskupit'],
    },
    {
      id: 'a:ungroup-tab',
      kind: 'action',
      title: msg('actUngroupTab'),
      actionId: 'ungroup-tab',
      keywords: ['remove from group', 'ungroup tab', 'odebrat ze skupiny'],
    },
    {
      id: 'a:collapse-groups',
      kind: 'action',
      title: msg('actCollapseGroups'),
      actionId: 'collapse-groups',
      keywords: ['collapse all groups', 'sbalit skupiny'],
    },
    {
      id: 'a:open-settings',
      kind: 'action',
      title: msg('actOpenSettings'),
      actionId: 'open-settings',
      keywords: ['settings', 'options', 'nastavení', 'předvolby'],
    },
  ]
  return actions
}

/**
 * Tabs are read live. Bookmarks and history are cached (storage.session):
 * returned immediately and refreshed in the background so the overlay does not wait for queries.
 */
export async function buildIndex(): Promise<IndexData> {
  const [session, settings] = await Promise.all([getSession(), loadSettings()])
  let cache = session.cache
  const age = cache ? Date.now() - cache.at : Infinity
  if (!cache || cache.key !== cacheKey(settings)) {
    // the only case that waits: no usable cache
    cache = await refreshCache(settings)
  } else if (age > FRESH_MS) {
    // even a stale cache is returned immediately and refreshed in the background
    void refreshCache(settings)
  }

  const on = settings.sources
  const [{ tabs, groups, groupActions }, windows, closed, { rates, note }, timers] =
    await Promise.all([
      on.tab ? loadTabs() : NO_TABS,
      on.tab ? loadWindows(session.invoker?.windowId) : [],
      on.closed ? loadClosed() : [],
      getRates(settings),
      listTimers(),
    ])
  return {
    items: [
      ...tabs,
      ...groups,
      ...windows,
      ...(on.bookmark ? cache.bookmarks : []),
      ...closed,
      ...(on.history ? cache.history : []),
      ...(on.action ? [...buildActions(), ...(on.tab ? groupActions : [])] : []),
    ],
    settings,
    rates,
    rateNote: note,
    timers,
    activeUrl: session.invoker?.url,
    invokedAt: session.invokedAt,
  }
}
