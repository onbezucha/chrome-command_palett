import type { ActionId, GroupAction, IndexData, ResultItem, TabAction } from './types'

export type Request =
  | { type: 'getIndex' }
  | { type: 'openCommandBar' }
  | { type: 'openItem'; item: ResultItem; background?: boolean }
  | { type: 'runAction'; id: ActionId; groupId?: number }
  | { type: 'groupAction'; action: GroupAction; groupId: number }
  | { type: 'getWindowUrls' }
  | { type: 'tabAction'; action: TabAction; tabId: number }
  | { type: 'startTimer'; ms: number; label: string }
  | { type: 'cancelTimer'; id: string }
  | { type: 'refreshRates' }
  | { type: 'getFavicon'; url: string }

/** Message from the service worker to the page (toggles the overlay). */
export interface ToggleOverlayMessage {
  type: 'toggleOverlay'
}

export interface ResponseMap {
  getIndex: IndexData
  openCommandBar: void
  openItem: void
  runAction: void
  groupAction: void
  getWindowUrls: string
  tabAction: void
  startTimer: void
  cancelTimer: void
  refreshRates: void
  getFavicon: string | undefined
}

export function send<K extends Request['type']>(
  req: Extract<Request, { type: K }>,
): Promise<ResponseMap[K]> {
  return chrome.runtime.sendMessage(req)
}

export function t(key: string, ...subs: string[]): string {
  return chrome.i18n.getMessage(key, subs) || key
}
