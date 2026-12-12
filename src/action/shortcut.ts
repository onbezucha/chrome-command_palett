/**
 * Rozdělí zkratku z `chrome.commands` na jednotlivé klávesy.
 * Na Macu Chrome vrací symboly bez oddělovače (`⌥K`, `⌘⇧K`), jinde `Alt+K`, `Ctrl+Shift+K`.
 */
export function parseShortcut(shortcut: string): string[] {
  if (!shortcut) return []
  return shortcut.includes('+') ? shortcut.split('+').filter(Boolean) : [...shortcut]
}
