/**
 * Zkopíruje text do schránky. `navigator.clipboard` na některých stránkách selže
 * (chybí fokus dokumentu, Permissions-Policy), proto záloha přes `execCommand('copy')`.
 * Vrací, jestli se kopírování povedlo.
 */
export async function copyText(text: string, root?: Node): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    /* zkusit zálohu */
  }
  const host = root instanceof ShadowRoot ? root : document.body
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  host.appendChild(ta)
  const active = document.activeElement
  try {
    ta.focus({ preventScroll: true })
    ta.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    ta.remove()
    if (active instanceof HTMLElement) active.focus({ preventScroll: true })
  }
}
