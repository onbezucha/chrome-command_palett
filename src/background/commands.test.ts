import { beforeEach, describe, expect, it, vi } from 'vitest'
import { installChromeMock, type ChromeMock } from '../test/chromeMock'
import { DEFAULT_SETTINGS, saveSettings } from '../shared/settings'
import { canInject, openCommandBar, openItem, runAction } from './commands'
import { getPopupWindowId, patchSession } from './session'

vi.mock('../commandbar/overlay?script', () => ({ default: 'overlay.js' }))

let chromeMock: ChromeMock

beforeEach(() => {
  chromeMock = installChromeMock()
})

describe('canInject', () => {
  it('allows regular websites only', () => {
    expect(canInject('https://example.com')).toBe(true)
    expect(canInject('http://localhost:3000')).toBe(true)
    expect(canInject('chrome://extensions')).toBe(false)
    expect(canInject('https://chromewebstore.google.com/detail/x')).toBe(false)
    expect(canInject('https://chrome.google.com/webstore/detail/x')).toBe(false)
    expect(canInject(undefined)).toBe(false)
  })
})

describe('openCommandBar', () => {
  it('toggles an overlay that is already on the page', async () => {
    chromeMock.tabs.query.mockResolvedValue([
      { id: 3, windowId: 1, url: 'https://example.com' } as chrome.tabs.Tab,
    ])
    await openCommandBar()
    expect(chromeMock.tabs.sendMessage).toHaveBeenCalledWith(3, { type: 'toggleOverlay' })
    expect(chromeMock.scripting.executeScript).not.toHaveBeenCalled()
  })

  it('injects the overlay when it is not on the page yet', async () => {
    chromeMock.tabs.query.mockResolvedValue([
      { id: 3, windowId: 1, url: 'https://example.com' } as chrome.tabs.Tab,
    ])
    chromeMock.tabs.sendMessage.mockRejectedValue(new Error('no receiver'))
    await openCommandBar()
    expect(chromeMock.scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 3 },
      files: ['overlay.js'],
    })
  })

  it('opens the popup fallback on chrome:// pages and remembers it', async () => {
    chromeMock.tabs.query.mockResolvedValue([
      { id: 3, windowId: 1, url: 'chrome://settings' } as chrome.tabs.Tab,
    ])
    await openCommandBar()
    expect(chromeMock.windows.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'popup' }),
    )
    expect(await getPopupWindowId()).toBe(500)
  })

  it('opens only one popup for concurrent calls', async () => {
    chromeMock.tabs.query.mockResolvedValue([])
    await Promise.all([openCommandBar(), openCommandBar()])
    expect(chromeMock.windows.create).toHaveBeenCalledTimes(1)
  })
})

describe('openItem', () => {
  it('switches to a tab', async () => {
    await openItem({ id: 'tab:5', kind: 'tab', title: 'T', tabId: 5, windowId: 2 })
    expect(chromeMock.tabs.update).toHaveBeenCalledWith(5, { active: true })
    expect(chromeMock.windows.update).toHaveBeenCalledWith(2, { focused: true })
  })

  it('switches to an already open URL instead of opening a duplicate', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, switchToExisting: true })
    chromeMock.tabs.query.mockResolvedValue([
      { id: 8, windowId: 4, url: 'https://example.com/' } as chrome.tabs.Tab,
    ])
    await openItem({ id: 'h:1', kind: 'history', title: 'E', url: 'https://example.com' })
    expect(chromeMock.tabs.update).toHaveBeenCalledWith(8, { active: true })
    expect(chromeMock.tabs.create).not.toHaveBeenCalled()
  })

  it('opens a new tab in the invoking window', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, switchToExisting: false })
    await patchSession({ invoker: { windowId: 9 } })
    await openItem({ id: 'bm:1', kind: 'bookmark', title: 'B', url: 'https://b.example' }, true)
    expect(chromeMock.tabs.create).toHaveBeenCalledWith({
      url: 'https://b.example',
      windowId: 9,
      active: false,
    })
  })

  it('never opens javascript: URLs', async () => {
    await openItem({ id: 'bm:x', kind: 'bookmark', title: 'X', url: 'javascript:alert(1)' })
    expect(chromeMock.tabs.create).not.toHaveBeenCalled()
  })

  it('restores a recently closed tab', async () => {
    await openItem({
      id: 'closed:s1',
      kind: 'closed',
      title: 'C',
      url: 'https://c.example',
      sessionId: 's1',
    })
    expect(chromeMock.sessions.restore).toHaveBeenCalledWith('s1')
  })
})

describe('runAction', () => {
  it('closes duplicate tabs in the invoking window', async () => {
    await patchSession({ invoker: { tabId: 1, windowId: 1 } })
    chromeMock.tabs.query.mockResolvedValue([
      { id: 1, url: 'https://a.example', active: true },
      { id: 2, url: 'https://a.example' },
      { id: 3, url: 'https://b.example' },
    ] as chrome.tabs.Tab[])
    await runAction('close-duplicates')
    expect(chromeMock.tabs.remove).toHaveBeenCalledWith([2])
  })

  it('opens the settings page', async () => {
    await runAction('open-settings')
    expect(chromeMock.runtime.openOptionsPage).toHaveBeenCalled()
  })
})
