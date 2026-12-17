// `?script` returns the path of the built file that can be injected with executeScript.
import overlayScript from '../commandbar/overlay?script'
import type { ToggleOverlayMessage } from '../shared/messages'
import type { ActionId, ResultItem } from '../shared/types'
import { centerIn, type Rect } from './bounds'
import { loadSettings } from '../shared/settings'
import { isOpenableUrl, normalizeUrl } from '../shared/url'
import { getPopupWindowId, getSession, patchSession, setPopupWindowId } from './session'
import {
  discardableTabIds,
  findDuplicateTabIds,
  otherTabIds,
  runTabAction,
  sortByDomain,
} from './tabActions'
import { collapseGroups, openGroup } from './groups'

const POPUP_URL = 'src/commandbar/popup.html'
const POPUP_SIZE = { width: 680, height: 560 }

/** The overlay can only be injected into regular websites; not chrome://, Web Store or New Tab. */
export function canInject(url?: string): boolean {
  if (!url || !/^https?:/i.test(url)) return false
  try {
    const u = new URL(url)
    if (u.hostname === 'chromewebstore.google.com') return false
    if (u.hostname === 'chrome.google.com' && u.pathname.startsWith('/webstore')) return false
  } catch {
    return false
  }
  return true
}

/** If the popup is already open, just bring it to front (returns true). */
async function focusExistingPopup(): Promise<boolean> {
  const id = await getPopupWindowId()
  if (id === undefined) return false
  try {
    await chrome.windows.update(id, { focused: true, drawAttention: true })
    return true
  } catch {
    await setPopupWindowId(undefined) // window is already closed
    return false
  }
}

async function openPopupFallback(windowId?: number) {
  if (await focusExistingPopup()) return
  let bounds: Partial<Rect> = { ...POPUP_SIZE }
  try {
    const win =
      windowId !== undefined
        ? await chrome.windows.get(windowId)
        : await chrome.windows.getLastFocused()
    if (win.left !== undefined && win.top !== undefined && win.width && win.height) {
      bounds = centerIn(
        { left: win.left, top: win.top, width: win.width, height: win.height },
        POPUP_SIZE,
      )
    }
  } catch {
    // default position
  }
  const win = await chrome.windows.create({
    url: chrome.runtime.getURL(POPUP_URL),
    type: 'popup',
    focused: true,
    ...bounds,
  })
  await setPopupWindowId(win?.id)
}

// Fast repeated clicks / shortcuts must not start several concurrent opens.
let opening: Promise<void> | null = null

export function openCommandBar(): Promise<void> {
  opening ??= doOpenCommandBar().finally(() => {
    opening = null
  })
  return opening
}

async function doOpenCommandBar(): Promise<void> {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  })
  await patchSession({
    invoker: { tabId: tab?.id, windowId: tab?.windowId, url: tab?.url },
    invokedAt: Date.now(),
  })

  if (tab?.id !== undefined && canInject(tab.url)) {
    // 1) the overlay is already on the page → toggle it
    try {
      await chrome.tabs.sendMessage(tab.id, {
        type: 'toggleOverlay',
      } satisfies ToggleOverlayMessage)
      return
    } catch {
      /* not injected */
    }
    // 2) inject it (the first injection opens the overlay itself)
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: [overlayScript],
      })
      return
    } catch {
      /* e.g. file:// without permission, restricted page → popup */
    }
  }
  await openPopupFallback(tab?.windowId)
}

export async function handleCommand(command: string): Promise<void> {
  if (command === 'open-command-bar') return openCommandBar()
}

export async function runAction(id: ActionId, groupId?: number): Promise<void> {
  const { invoker } = await getSession()
  switch (id) {
    case 'new-tab':
      try {
        await chrome.tabs.create({ windowId: invoker?.windowId })
        if (invoker?.windowId !== undefined) {
          await chrome.windows.update(invoker.windowId, { focused: true })
        }
      } catch {
        await chrome.tabs.create({})
      }
      return
    case 'copy-url':
      return // the UI copies (clipboard only works from the page)
    case 'close-others': {
      if (invoker?.tabId === undefined || invoker.windowId === undefined) return
      const tabs = await chrome.tabs.query({ windowId: invoker.windowId })
      await chrome.tabs.remove(otherTabIds(tabs, invoker.tabId))
      return
    }
    case 'close-duplicates': {
      if (invoker?.windowId === undefined) return
      const tabs = await chrome.tabs.query({ windowId: invoker.windowId })
      await chrome.tabs.remove(findDuplicateTabIds(tabs))
      return
    }
    case 'to-new-window':
      if (invoker?.tabId !== undefined) await runTabAction('new-window', invoker.tabId)
      return
    case 'open-settings':
      await chrome.runtime.openOptionsPage()
      return
    case 'copy-all-urls':
      return // the UI copies the result of `getWindowUrls`
    case 'new-group':
      if (invoker?.tabId !== undefined) await chrome.tabs.group({ tabIds: invoker.tabId })
      return
    case 'add-to-group':
      if (invoker?.tabId !== undefined && groupId !== undefined) {
        await chrome.tabs.group({ tabIds: invoker.tabId, groupId })
      }
      return
    case 'ungroup-tab':
      if (invoker?.tabId !== undefined) await chrome.tabs.ungroup(invoker.tabId)
      return
    case 'collapse-groups':
      if (invoker?.windowId !== undefined) await collapseGroups(invoker.windowId)
      return
    case 'reopen-window': {
      const sessions = await chrome.sessions.getRecentlyClosed()
      const win = sessions.find((s) => s.window?.sessionId)?.window
      if (win?.sessionId) await chrome.sessions.restore(win.sessionId)
      return
    }
    case 'sort-tabs': {
      if (invoker?.windowId === undefined) return
      const ids = sortByDomain(await chrome.tabs.query({ windowId: invoker.windowId }))
      // sorted ungrouped tabs go to the end of the strip, after pinned tabs and groups
      if (ids.length > 1) await chrome.tabs.move(ids, { windowId: invoker.windowId, index: -1 })
      return
    }
    case 'discard-inactive': {
      const ids = discardableTabIds(await chrome.tabs.query({}))
      // some tabs cannot be discarded (e.g. chrome:// pages); the others still are
      await Promise.allSettled(ids.map((tabId) => chrome.tabs.discard(tabId)))
      return
    }
  }
}

/** URLs of all tabs in the window the Command Bar was opened from, one per line. */
export async function getWindowUrls(): Promise<string> {
  const { invoker } = await getSession()
  if (invoker?.windowId === undefined) return ''
  const tabs = await chrome.tabs.query({ windowId: invoker.windowId })
  return tabs
    .map((t) => t.url)
    .filter((u): u is string => !!u)
    .join('\n')
}

/**
 * If the URL is already open, switch to that tab instead of opening a duplicate (per settings).
 * Returns true if an existing tab was used.
 */
async function switchToExisting(url: string, background: boolean): Promise<boolean> {
  const settings = await loadSettings()
  if (!settings.switchToExisting) return false
  const target = normalizeUrl(url)
  const tabs = await chrome.tabs.query({})
  const hit = tabs.find((t) => t.id !== undefined && t.url && normalizeUrl(t.url) === target)
  if (!hit || hit.id === undefined) return false
  if (!background) {
    await chrome.tabs.update(hit.id, { active: true })
    await chrome.windows.update(hit.windowId, { focused: true })
  }
  return true
}

export async function openItem(item: ResultItem, background = false): Promise<void> {
  if (item.kind === 'group' && item.groupId !== undefined) return openGroup(item.groupId)
  if (item.kind === 'window' && item.windowId !== undefined) {
    const win = await chrome.windows.get(item.windowId)
    // restore a minimized window first, otherwise `focused` is not enough
    await chrome.windows.update(item.windowId, {
      focused: true,
      ...(win.state === 'minimized' ? { state: 'normal' as const } : {}),
    })
    return
  }
  if (item.kind === 'tab' && item.tabId !== undefined) {
    await chrome.tabs.update(item.tabId, { active: true })
    if (item.windowId !== undefined) await chrome.windows.update(item.windowId, { focused: true })
    return
  }
  // restore always opens an active tab; in the background a plain tab with the URL is opened instead
  if (item.kind === 'closed' && item.sessionId && !(background && item.url)) {
    if (item.url && (await switchToExisting(item.url, background))) return
    await chrome.sessions.restore(item.sessionId)
    return
  }
  if (!item.url || !isOpenableUrl(item.url)) return
  if (await switchToExisting(item.url, background)) return
  const { invoker } = await getSession()
  try {
    await chrome.tabs.create({
      url: item.url,
      windowId: invoker?.windowId,
      active: !background,
    })
    // From the fallback popup its own window has focus; the target window must get focus.
    if (!background && invoker?.windowId !== undefined) {
      await chrome.windows.update(invoker.windowId, { focused: true })
    }
  } catch {
    // the window no longer exists or is a popup (has no tab strip)
    await chrome.tabs.create({ url: item.url, active: !background })
  }
}
