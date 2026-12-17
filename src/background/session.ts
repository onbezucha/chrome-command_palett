import type { ResultItem } from '../shared/types'

/** Service worker state: all in storage.session, no global variables. */
export interface Invoker {
  tabId?: number
  windowId?: number
  url?: string
}

export interface Cache {
  at: number
  key: string
  bookmarks: ResultItem[]
  history: ResultItem[]
}

export interface Session {
  invoker?: Invoker
  invokedAt?: number
  cache?: Cache
}

// Each part has its own key so concurrent writes (open vs cache refresh) do not overwrite each other.
const INVOKE_KEY = 'trail-invoke'
const CACHE_KEY = 'trail-cache'

interface Invoke {
  invoker?: Invoker
  invokedAt?: number
}

export async function getSession(): Promise<Session> {
  const got = await chrome.storage.session.get([INVOKE_KEY, CACHE_KEY])
  const invoke = (got[INVOKE_KEY] as Invoke | undefined) ?? {}
  return {
    invoker: invoke.invoker,
    invokedAt: invoke.invokedAt,
    cache: got[CACHE_KEY] as Cache,
  }
}

export async function patchSession(patch: Partial<Session>): Promise<void> {
  if ('invoker' in patch || 'invokedAt' in patch) {
    const got = await chrome.storage.session.get(INVOKE_KEY)
    const cur = (got[INVOKE_KEY] as Invoke | undefined) ?? {}
    await chrome.storage.session.set({
      [INVOKE_KEY]: {
        invoker: 'invoker' in patch ? patch.invoker : cur.invoker,
        invokedAt: 'invokedAt' in patch ? patch.invokedAt : cur.invokedAt,
      },
    })
  }
  if ('cache' in patch) {
    if (patch.cache) await chrome.storage.session.set({ [CACHE_KEY]: patch.cache })
    else await chrome.storage.session.remove(CACHE_KEY)
  }
}

// Id of the fallback popup window; own key so it is not overwritten with the rest of the state.
const POPUP_KEY = 'cp-popup-window'

export async function getPopupWindowId(): Promise<number | undefined> {
  const got = await chrome.storage.session.get(POPUP_KEY)
  const id = got[POPUP_KEY]
  return typeof id === 'number' ? id : undefined
}

export async function setPopupWindowId(id: number | undefined): Promise<void> {
  if (id === undefined) await chrome.storage.session.remove(POPUP_KEY)
  else await chrome.storage.session.set({ [POPUP_KEY]: id })
}
