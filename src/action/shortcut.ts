/**
 * Splits a `chrome.commands` shortcut into individual keys.
 * On Mac Chrome returns symbols without a separator (`⌥K`, `⌘⇧K`), elsewhere `Alt+K`, `Ctrl+Shift+K`.
 */
export function parseShortcut(shortcut: string): string[] {
  if (!shortcut) return []
  return shortcut.includes('+') ? shortcut.split('+').filter(Boolean) : [...shortcut]
}
