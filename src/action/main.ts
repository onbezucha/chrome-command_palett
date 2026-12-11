import { send, t } from '../shared/messages'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** Zkratka přiřazená příkazu `open-command-bar` (uživatel ji může změnit v chrome://extensions/shortcuts). */
async function currentShortcut(): Promise<string> {
  const cmds = await chrome.commands.getAll()
  return cmds.find((c) => c.name === 'open-command-bar')?.shortcut ?? ''
}

function renderKeys(shortcut: string) {
  const box = $('keys')
  if (!shortcut) {
    const s = document.createElement('span')
    s.className = 'unset'
    s.textContent = t('popupNoShortcut')
    box.append(s)
    return
  }
  // Na Macu vrací Chrome symboly bez oddělovače (⌥K), jinde `Alt+K`.
  const parts = shortcut.includes('+') ? shortcut.split('+') : [...shortcut]
  for (const p of parts) {
    const k = document.createElement('kbd')
    k.textContent = p
    box.append(k)
  }
}

async function main() {
  $('title').textContent = t('popupTitle')
  $('hint').textContent = t('popupHint')
  $('open').textContent = t('popupOpenNow')
  $('shortcut').textContent = t('popupChangeShortcut')
  $('settings').textContent = t('popupSettings')

  renderKeys(await currentShortcut())

  $('open').addEventListener('click', async () => {
    await send({ type: 'openCommandBar' })
    window.close()
  })
  $('shortcut').addEventListener('click', () => {
    void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
    window.close()
  })
  $('settings').addEventListener('click', () => {
    void chrome.runtime.openOptionsPage()
    window.close()
  })
}

void main()
