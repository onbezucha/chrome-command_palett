import { send, t } from '../shared/messages'
import { parseShortcut } from './shortcut'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Shortcut assigned to the `open-command-bar` command (the user can change it in chrome://extensions/shortcuts). */
async function currentShortcut(): Promise<string> {
  try {
    const cmds = await chrome.commands.getAll()
    return cmds.find((c) => c.name === 'open-command-bar')?.shortcut ?? ''
  } catch {
    return ''
  }
}

function icon(paths: string[], cls = ''): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', `ico ${cls}`.trim())
  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, 'path')
    p.setAttribute('d', d)
    svg.append(p)
  }
  return svg
}

const keyboardIcon = () =>
  icon([
    'M4 6h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 6z',
    'M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9',
  ])
const externalIcon = () => icon(['M7 17 17 7M8 7h9v9'], 'ext')

/** Button leading to chrome://extensions/shortcuts (opens a new tab, the popup closes). */
function shortcutButton(className: string, label: string): HTMLButtonElement {
  const b = document.createElement('button')
  b.className = className
  b.title = t('popupChangeShortcutTitle')
  b.append(keyboardIcon(), label, externalIcon())
  b.addEventListener('click', () => {
    void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
    window.close()
  })
  return b
}

function openButton(className: string): HTMLButtonElement {
  const b = document.createElement('button')
  b.className = className
  b.textContent = t('popupOpenNow')
  b.addEventListener('click', async () => {
    await send({ type: 'openCommandBar' })
    window.close()
  })
  return b
}

function renderCard(shortcut: string) {
  const card = $('card')
  const slot = $('open-slot')
  if (!shortcut) {
    // Without a shortcut, settings are the only useful action, so it is the primary one.
    const s = document.createElement('div')
    s.className = 'unset'
    s.textContent = t('popupNoShortcut')
    card.append(s, shortcutButton('primary', t('popupSetShortcut')))
    $('hint').textContent = t('popupHintNone')
    slot.append(openButton('secondary'))
    return
  }
  const parts = parseShortcut(shortcut)
  const keys = document.createElement('div')
  keys.className = 'keys'
  keys.setAttribute('role', 'img')
  keys.setAttribute('aria-label', parts.join(' '))
  for (const p of parts) {
    const k = document.createElement('kbd')
    k.textContent = p
    keys.append(k)
  }
  card.append(keys, shortcutButton('pill', t('popupChangeShortcut')))
  $('hint').textContent = t('popupHint')
  const open = openButton('primary')
  slot.append(open)
  open.focus()
}

async function main() {
  $('title').textContent = t('popupTitle')
  $('settings-label').textContent = t('popupSettings')
  renderCard(await currentShortcut())
  $('settings').addEventListener('click', () => {
    void chrome.runtime.openOptionsPage()
    window.close()
  })
}

void main()
