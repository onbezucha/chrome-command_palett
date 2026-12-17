import type { ToggleOverlayMessage } from '../shared/messages'
import { mountCommandBar, type Mounted } from './mount'

// Injected with chrome.scripting.executeScript after the shortcut (activeTab).
// The module is evaluated once per page: the first injection opens the overlay,
// further shortcuts toggle it with the `toggleOverlay` message.

let mounted: Mounted | null = null
let opening = false

function onEscape(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    close()
  }
}

function close() {
  window.removeEventListener('keydown', onEscape, true)
  mounted?.unmount()
  mounted = null
}

/** Selected text on the page (form fields too); read before the overlay takes focus. */
function selectedText(): string {
  let text = ''
  try {
    const el = document.activeElement
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      text = el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0)
    } else {
      text = window.getSelection()?.toString() ?? ''
    }
  } catch {
    /* some input types have no selectionStart */
  }
  return text.replace(/\s+/g, ' ').trim().slice(0, 200)
}

async function open() {
  if (mounted || opening) return
  opening = true
  try {
    const selection = selectedText()
    mounted = await mountCommandBar(document.documentElement, 'overlay', close, selection)
    // Esc works even when the page steals focus from the input.
    window.addEventListener('keydown', onEscape, true)
  } catch (err) {
    console.debug('[command-palette] failed to open the overlay', err)
  } finally {
    opening = false
  }
}

chrome.runtime.onMessage.addListener((msg: ToggleOverlayMessage) => {
  if (msg?.type === 'toggleOverlay') {
    if (mounted) close()
    else void open()
  }
})

void open()
