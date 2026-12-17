import { vi } from 'vitest'

/** In-memory `chrome.storage` area with the promise-based API used by the extension. */
function storageArea() {
  let data: Record<string, unknown> = {}
  const pick = (keys?: string | string[] | null) => {
    if (keys === undefined || keys === null) return { ...data }
    const list = Array.isArray(keys) ? keys : [keys]
    return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, data[k]]))
  }
  return {
    get: vi.fn(async (keys?: string | string[] | null) => structuredClone(pick(keys))),
    set: vi.fn(async (items: Record<string, unknown>) => {
      data = { ...data, ...structuredClone(items) }
    }),
    remove: vi.fn(async (keys: string | string[]) => {
      for (const k of Array.isArray(keys) ? keys : [keys]) delete data[k]
    }),
    clear: vi.fn(async () => {
      data = {}
    }),
    /** Test helper: the raw stored data. */
    dump: () => data,
  }
}

const event = () => ({ addListener: vi.fn(), removeListener: vi.fn() })

export type ChromeMock = ReturnType<typeof createChromeMock>

/**
 * Minimal `chrome.*` mock for unit tests of the service worker. Every API is a `vi.fn()`,
 * so tests can override return values with `mockResolvedValue`.
 */
export function createChromeMock() {
  return {
    storage: {
      local: storageArea(),
      session: storageArea(),
      onChanged: event(),
    },
    runtime: {
      getURL: vi.fn((path: string) => `chrome-extension://test-id/${path}`),
      openOptionsPage: vi.fn(async () => {}),
      onMessage: event(),
      onInstalled: event(),
      onStartup: event(),
    },
    i18n: {
      getMessage: vi.fn((key: string, subs?: string | string[]) => {
        const list = subs === undefined ? [] : Array.isArray(subs) ? subs : [subs]
        return list.length ? `${key}(${list.join(',')})` : key
      }),
      getUILanguage: vi.fn(() => 'en'),
    },
    tabs: {
      query: vi.fn(async (): Promise<chrome.tabs.Tab[]> => []),
      get: vi.fn(async (id: number) => ({ id }) as chrome.tabs.Tab),
      create: vi.fn(async (props: object) => ({ id: 999, ...props }) as chrome.tabs.Tab),
      update: vi.fn(async (id: number, props: object) => ({ id, ...props }) as chrome.tabs.Tab),
      remove: vi.fn(async () => {}),
      duplicate: vi.fn(async () => undefined),
      discard: vi.fn(async () => undefined),
      move: vi.fn(async () => []),
      group: vi.fn(async () => 1),
      ungroup: vi.fn(async () => {}),
      sendMessage: vi.fn(async () => undefined),
    },
    tabGroups: {
      query: vi.fn(async (): Promise<chrome.tabGroups.TabGroup[]> => []),
      get: vi.fn(async (id: number) => ({ id }) as chrome.tabGroups.TabGroup),
      update: vi.fn(async () => undefined),
      TAB_GROUP_ID_NONE: -1,
    },
    windows: {
      get: vi.fn(async (id: number) => ({ id, state: 'normal' }) as chrome.windows.Window),
      getAll: vi.fn(async (): Promise<chrome.windows.Window[]> => []),
      getLastFocused: vi.fn(async () => ({ id: 1 }) as chrome.windows.Window),
      create: vi.fn(async () => ({ id: 500 }) as chrome.windows.Window),
      update: vi.fn(async () => ({}) as chrome.windows.Window),
      WINDOW_ID_NONE: -1,
    },
    sessions: {
      getRecentlyClosed: vi.fn(async (): Promise<chrome.sessions.Session[]> => []),
      restore: vi.fn(async () => ({}) as chrome.sessions.Session),
    },
    bookmarks: {
      getTree: vi.fn(async (): Promise<chrome.bookmarks.BookmarkTreeNode[]> => []),
    },
    history: {
      search: vi.fn(async (): Promise<chrome.history.HistoryItem[]> => []),
    },
    alarms: {
      create: vi.fn(async () => {}),
      clear: vi.fn(async () => true),
      onAlarm: event(),
    },
    notifications: {
      create: vi.fn(async () => ''),
    },
    scripting: {
      executeScript: vi.fn(async () => []),
    },
    commands: {
      onCommand: event(),
      getAll: vi.fn(async () => []),
    },
  }
}

/** Installs a fresh mock as the global `chrome` and returns it. */
export function installChromeMock(): ChromeMock {
  const mock = createChromeMock()
  vi.stubGlobal('chrome', mock)
  return mock
}
