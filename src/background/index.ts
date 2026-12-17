import type { Request } from '../shared/messages'
import { buildIndex, warmCache } from './indexCache'
import { getWindowUrls, handleCommand, openCommandBar, openItem, runAction } from './commands'
import { runGroupAction } from './groups'
import { refreshRates } from './rates'
import { patchSession } from './session'
import { runTabAction } from './tabActions'
import { cancelTimer, onAlarm, startTimer } from './timers'
import { getFavicon } from './favicon'

// The service worker is stateless: all listeners are registered synchronously at the top level,
// state lives in chrome.storage.session / local.

chrome.commands.onCommand.addListener((command) => void handleCommand(command))
chrome.alarms.onAlarm.addListener((alarm) => void onAlarm(alarm))

chrome.runtime.onMessage.addListener((req: Request, _sender, sendResponse) => {
  const run = async () => {
    switch (req.type) {
      case 'getIndex':
        return buildIndex()
      case 'openCommandBar':
        return openCommandBar()
      case 'openItem':
        return openItem(req.item, req.background)
      case 'tabAction':
        return runTabAction(req.action, req.tabId)
      case 'runAction':
        return runAction(req.id, req.groupId)
      case 'groupAction':
        return runGroupAction(req.action, req.groupId)
      case 'getWindowUrls':
        return getWindowUrls()
      case 'startTimer':
        return startTimer(req.ms, req.label)
      case 'cancelTimer':
        return cancelTimer(req.id)
      case 'refreshRates':
        await refreshRates(true)
        return
      case 'getFavicon':
        return getFavicon(req.url)
    }
  }
  run().then(sendResponse, (err) => {
    console.error('[command-palette]', err)
    sendResponse(undefined)
  })
  return true // the response is asynchronous
})

// After a settings change the bookmark and history cache is dropped (new period / limit).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes['cp-settings']) void patchSession({ cache: undefined })
})

// Clean up stale state after install/update.
chrome.runtime.onInstalled.addListener(async () => {
  await patchSession({ cache: undefined })
  await warmCache()
})

chrome.runtime.onStartup.addListener(() => void warmCache())
