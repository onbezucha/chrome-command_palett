import { describe, expect, it } from 'vitest'
import { relativeTime, splitMatches } from './highlight'

const hits = (t: string, q: string) =>
  splitMatches(t, q)
    .filter((p) => p.hit)
    .map((p) => p.text)

describe('splitMatches', () => {
  it('without a query returns the whole text', () => {
    expect(splitMatches('Jira board', '')).toEqual([{ text: 'Jira board', hit: false }])
  })
  it('ignores case and diacritics, returns the original text', () => {
    expect(hits('Příliš žluťoučký kůň', 'zlut')).toEqual(['žluť'])
    expect(hits('Café', 'CAFE')).toEqual(['Café'])
  })
  it('several words, overlaps merged', () => {
    expect(hits('jira board', 'jira bo')).toEqual(['jira', 'bo'])
    expect(hits('abcdef', 'abc cde')).toEqual(['abcde'])
  })
  it('parts add up to the original text', () => {
    const t = 'Ještě 😀 něco'
    expect(
      splitMatches(t, 'jeste neco')
        .map((p) => p.text)
        .join(''),
    ).toBe(t)
  })
  it('nic nenalezeno', () => {
    expect(hits('abc', 'xyz')).toEqual([])
  })
})

describe('relativeTime', () => {
  const now = Date.UTC(2026, 11, 3, 12)
  it('hours and days in Czech and English', () => {
    expect(relativeTime(now - 3 * 3_600_000, now, 'en')).toBe('3 hours ago')
    expect(relativeTime(now - 86_400_000, now, 'en')).toBe('yesterday')
    expect(relativeTime(now - 2 * 86_400_000, now, 'cs')).toBe('předevčírem')
    expect(relativeTime(now - 5_000, now, 'cs', 'právě teď')).toBe('právě teď')
  })
})
