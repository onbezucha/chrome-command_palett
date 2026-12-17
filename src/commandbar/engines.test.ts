import { describe, expect, it } from 'vitest'
import { DEFAULT_ENGINES, engineTarget, engineUrl, isQuickLink, type Engine } from './engines'

const yt = DEFAULT_ENGINES.find((e) => e.id === 'youtube')!
const jira: Engine = {
  id: 'jira',
  name: 'Jira',
  aliases: ['jira'],
  url: 'https://jira.example.com/board',
}

describe('engines', () => {
  it('encodes the search text', () => {
    expect(engineUrl(yt, ' cats & dogs ')).toBe(
      'https://www.youtube.com/results?search_query=cats%20%26%20dogs',
    )
  })

  it('a URL without %s is a quick link', () => {
    expect(isQuickLink(jira)).toBe(true)
    expect(isQuickLink(yt)).toBe(false)
  })

  it('engineTarget: search, quick link and home page', () => {
    expect(engineTarget(yt, 'cats')).toEqual({
      url: 'https://www.youtube.com/results?search_query=cats',
      kind: 'search',
    })
    expect(engineTarget(yt, '  ')).toEqual({ url: 'https://www.youtube.com/', kind: 'site' })
    expect(engineTarget(jira, 'ignored')).toEqual({
      url: 'https://jira.example.com/board',
      kind: 'link',
    })
  })
})
