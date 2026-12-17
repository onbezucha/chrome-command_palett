import { beforeEach, describe, expect, it } from 'vitest'
import { installChromeMock } from '../test/chromeMock'
import { getPopupWindowId, getSession, patchSession, setPopupWindowId } from './session'

beforeEach(() => {
  installChromeMock()
})

describe('session', () => {
  it('is empty by default', async () => {
    expect(await getSession()).toEqual({
      invoker: undefined,
      invokedAt: undefined,
      cache: undefined,
    })
  })

  it('patches invoker and invokedAt without losing the other field', async () => {
    await patchSession({ invoker: { tabId: 1, windowId: 2 }, invokedAt: 100 })
    await patchSession({ invokedAt: 200 })
    const s = await getSession()
    expect(s.invoker).toEqual({ tabId: 1, windowId: 2 })
    expect(s.invokedAt).toBe(200)
  })

  it('stores and clears the cache independently of the invoker', async () => {
    const cache = { at: 1, key: 'k', bookmarks: [], history: [] }
    await patchSession({ invoker: { tabId: 1 } })
    await patchSession({ cache })
    expect((await getSession()).cache).toEqual(cache)
    await patchSession({ cache: undefined })
    const s = await getSession()
    expect(s.cache).toBeUndefined()
    expect(s.invoker).toEqual({ tabId: 1 })
  })

  it('stores the popup window id', async () => {
    expect(await getPopupWindowId()).toBeUndefined()
    await setPopupWindowId(42)
    expect(await getPopupWindowId()).toBe(42)
    await setPopupWindowId(undefined)
    expect(await getPopupWindowId()).toBeUndefined()
  })
})
