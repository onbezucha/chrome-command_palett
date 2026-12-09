import { render } from 'preact'
import css from './commandbar.css?inline'
import { CommandBar } from './CommandBar'
import { send } from '../shared/messages'

export interface Mounted {
  host: HTMLElement
  unmount: () => void
}

/** Vytvoří Shadow DOM hostitele s Command Barem (sdílí overlay i popup). */
export async function mountCommandBar(
  parent: HTMLElement,
  mode: 'overlay' | 'popup',
  onClose: () => void,
  initialQuery?: string,
): Promise<Mounted> {
  const index = await send({ type: 'getIndex' })

  const host = document.createElement('trail-command-bar')
  if (mode === 'overlay') {
    host.style.cssText = 'display: block; position: fixed; inset: 0; z-index: 2147483647;'
  }
  // closed: skripty hostitelské stránky nesmí číst obsah dialogu (taby, historie, dotaz)
  const shadow = host.attachShadow({ mode: 'closed' })
  // psaní v dialogu nemá bublat do stránky (capture listenery stránky to ale nezastaví)
  for (const type of ['keydown', 'keyup', 'keypress'] as const) {
    host.addEventListener(type, (e) => e.stopPropagation())
  }
  const style = document.createElement('style')
  style.textContent = css
  const container = document.createElement('div')
  shadow.append(style, container)
  parent.appendChild(host)

  const started = index.invokedAt
  render(
    <CommandBar
      index={index}
      mode={mode}
      onClose={onClose}
      initialQuery={initialQuery}
      onReady={() => {
        if (started) {
          console.debug(`[trail] zkratka → vykreslení: ${Date.now() - started} ms`)
        }
      }}
    />,
    container,
  )

  return {
    host,
    unmount: () => {
      render(null, container)
      host.remove()
    },
  }
}
