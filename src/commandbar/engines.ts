export interface Engine {
  id: string
  name: string
  /** prefixes without `@`, lowercase and without diacritics */
  aliases: string[]
  /** `%s` is replaced with the encoded query; a URL without `%s` is a quick link */
  url: string
}

/** A quick link opens a fixed URL (`@jira` → https://jira.example.com) instead of searching. */
export const isQuickLink = (engine: Engine): boolean => !engine.url.includes('%s')

export const DEFAULT_ENGINES: Engine[] = [
  {
    id: 'google',
    name: 'Google',
    aliases: ['g', 'google'],
    url: 'https://www.google.com/search?q=%s',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    aliases: ['yt', 'youtube'],
    url: 'https://www.youtube.com/results?search_query=%s',
  },
  {
    id: 'github',
    name: 'GitHub',
    aliases: ['gh', 'github'],
    url: 'https://github.com/search?q=%s',
  },
  {
    id: 'mapy',
    name: 'Mapy.com',
    aliases: ['m', 'mapy', 'maps'],
    url: 'https://mapy.com/cs/zakladni?q=%s',
  },
  {
    id: 'wikipedia',
    name: 'Wikipedie',
    aliases: ['w', 'wiki'],
    url: 'https://cs.wikipedia.org/w/index.php?search=%s',
  },
  { id: 'npm', name: 'npm', aliases: ['npm'], url: 'https://www.npmjs.com/search?q=%s' },
]

export function engineUrl(engine: Engine, text: string): string {
  return engine.url.replace('%s', encodeURIComponent(text.trim()))
}

export interface EngineTarget {
  url: string
  /** `search` = search for the text, `link` = quick link, `site` = home page (no text yet) */
  kind: 'search' | 'link' | 'site'
}

/** What Enter opens in engine mode (`@yt cats`, `@yt`, `@jira`). */
export function engineTarget(engine: Engine, text: string): EngineTarget {
  if (isQuickLink(engine)) return { url: engine.url, kind: 'link' }
  if (text.trim()) return { url: engineUrl(engine, text), kind: 'search' }
  try {
    return { url: new URL(engine.url.replace('%s', '')).origin + '/', kind: 'site' }
  } catch {
    return { url: engineUrl(engine, ''), kind: 'site' }
  }
}
