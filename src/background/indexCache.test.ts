import { beforeEach, describe, expect, it } from 'vitest'
import { installChromeMock, type ChromeMock } from '../test/chromeMock'
import { DEFAULT_SETTINGS, saveSettings } from '../shared/settings'
import { buildIndex } from './indexCache'
import { getSession, patchSession } from './session'

let chromeMock: ChromeMock

const tab = (id: number, url: string, extra: Partial<chrome.tabs.Tab> = {}) =>
  ({ id, url, title: `Tab ${id}`, windowId: 1, index: id, ...extra }) as chrome.tabs.Tab

beforeEach(() => {
  chromeMock = installChromeMock()
})

describe('buildIndex', () => {
  it('lists tabs with host and group in the subtitle, without own extension pages', async () => {
    chromeMock.tabs.query.mockResolvedValue([
      tab(1, 'https://www.example.com/a', { groupId: 7 }),
      tab(2, 'chrome-extension://test-id/src/commandbar/popup.html'),
    ])
    chromeMock.tabGroups.query.mockResolvedValue([
      { id: 7, title: 'Work' } as chrome.tabGroups.TabGroup,
    ])
    chromeMock.windows.getAll.mockResolvedValue([{ id: 1 } as chrome.windows.Window])
    const { items } = await buildIndex()
    const tabs = items.filter((i) => i.kind === 'tab')
    expect(tabs).toHaveLength(1)
    expect(tabs[0]?.subtitle).toBe('example.com · Work')
  })

  it('walks the bookmark tree with folder paths', async () => {
    chromeMock.bookmarks.getTree.mockResolvedValue([
      {
        id: '0',
        title: '',
        children: [
          {
            id: '1',
            title: 'Bar',
            children: [{ id: '2', title: 'Docs', url: 'https://docs.example.com' }],
          },
        ],
      },
    ] as chrome.bookmarks.BookmarkTreeNode[])
    const { items } = await buildIndex()
    const bm = items.find((i) => i.kind === 'bookmark')
    expect(bm).toMatchObject({ title: 'Docs', subtitle: 'Bar', url: 'https://docs.example.com' })
  })

  it('stores bookmarks and history in the session cache', async () => {
    chromeMock.history.search.mockResolvedValue([
      { id: '5', url: 'https://h.example.com', title: 'H', visitCount: 3 },
    ])
    await buildIndex()
    const { cache } = await getSession()
    expect(cache?.history[0]).toMatchObject({ id: 'h:5', visits: 3 })
  })

  it('returns a fresh cache without querying history again', async () => {
    await patchSession({
      cache: {
        at: Date.now(),
        key: `${DEFAULT_SETTINGS.historyDays}:${DEFAULT_SETTINGS.historyMax}`,
        bookmarks: [],
        history: [{ id: 'h:cached', kind: 'history', title: 'Cached' }],
      },
    })
    const { items } = await buildIndex()
    expect(items.some((i) => i.id === 'h:cached')).toBe(true)
    expect(chromeMock.history.search).not.toHaveBeenCalled()
  })

  it('lists recently closed tabs, including up to 3 tabs of a closed window', async () => {
    chromeMock.sessions.getRecentlyClosed.mockResolvedValue([
      { lastModified: 10, tab: { sessionId: 's1', url: 'https://a.example', title: 'A' } },
      {
        lastModified: 5,
        window: {
          tabs: [1, 2, 3, 4].map((n) => ({ sessionId: `w${n}`, url: `https://w${n}.example` })),
        },
      },
    ] as chrome.sessions.Session[])
    const { items } = await buildIndex()
    const closed = items.filter((i) => i.kind === 'closed')
    expect(closed.map((c) => c.sessionId)).toEqual(['s1', 'w1', 'w2', 'w3'])
    expect(closed[0]?.lastUsed).toBe(10_000)
  })

  it('respects disabled sources', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      sources: { ...DEFAULT_SETTINGS.sources, tab: false, action: false },
    })
    chromeMock.tabs.query.mockResolvedValue([tab(1, 'https://example.com')])
    const { items } = await buildIndex()
    expect(items.some((i) => i.kind === 'tab' || i.kind === 'action')).toBe(false)
    expect(chromeMock.tabs.query).not.toHaveBeenCalled()
  })

  it('includes the built-in commands', async () => {
    const { items } = await buildIndex()
    const ids = items.filter((i) => i.kind === 'action').map((i) => i.actionId)
    expect(ids).toContain('new-tab')
    expect(ids).toContain('open-settings')
  })
  it('lists tab groups and an "add to group" command per group', async () => {
    chromeMock.tabs.query.mockResolvedValue([tab(1, 'https://example.com', { groupId: 7 })])
    chromeMock.tabGroups.query.mockResolvedValue([
      { id: 7, title: 'Work', color: 'green', collapsed: false, windowId: 1 },
    ] as chrome.tabGroups.TabGroup[])
    const { items } = await buildIndex()
    expect(items.find((i) => i.kind === 'group')).toMatchObject({ title: 'Work', groupId: 7 })
    expect(items.find((i) => i.actionId === 'add-to-group')).toMatchObject({ groupId: 7 })
  })
})
