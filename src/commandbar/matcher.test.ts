import { describe, expect, it } from 'vitest'
import { dedupe, rank, recencyBoost } from './matcher'
import type { ResultItem } from '../shared/types'

const NOW = 1_800_000_000_000
const DAY = 86_400_000

const tab = (id: number, title: string, url: string, ageDays = 0): ResultItem => ({
  id: `tab:${id}`,
  kind: 'tab',
  title,
  url,
  tabId: id,
  lastUsed: NOW - ageDays * DAY,
})
const bm = (id: number, title: string, url: string): ResultItem => ({
  id: `bm:${id}`,
  kind: 'bookmark',
  title,
  url,
})
const hist = (id: number, title: string, url: string, ageDays = 1): ResultItem => ({
  id: `h:${id}`,
  kind: 'history',
  title,
  url,
  lastUsed: NOW - ageDays * DAY,
})
const action = (id: string, title: string, keywords: string[] = []): ResultItem => ({
  id: `a:${id}`,
  kind: 'action',
  title,
  actionId: 'new-tab',
  keywords,
})

describe('rank', () => {
  const items = [
    hist(1, 'Google Analytics – dokumentace', 'https://support.google.com/analytics'),
    bm(1, 'Analytika wiki', 'https://wiki.example.com/analytika'),
    tab(1, 'Google Analytics – Přehled', 'https://analytics.google.com/'),
    action('new', 'Nový panel', ['new tab', 'otevřít']),
  ]

  it('orders groups: tabs > bookmarks > history > commands', () => {
    const r = rank(items, 'analy', null, NOW)
    expect(r.map((x) => x.kind)).toEqual(['tab', 'bookmark', 'history'])
  })

  it('a filter limits the source', () => {
    const r = rank(items, '', 'bookmark', NOW)
    expect(r.every((x) => x.kind === 'bookmark')).toBe(true)
  })

  it('ignoruje diakritiku', () => {
    expect(rank(items, 'novy panel', null, NOW).map((x) => x.kind)).toContain('action')
  })

  it('empty query: tabs by recency, then the rest', () => {
    const r = rank(
      [tab(1, 'Starý', 'https://a.cz', 5), tab(2, 'Nový', 'https://b.cz', 0)],
      '',
      null,
      NOW,
    )
    expect(r.map((x) => x.title)).toEqual(['Nový', 'Starý'])
  })

  it('recency boost favours a fresh item on an equal match', () => {
    const r = rank(
      [hist(1, 'Report Q4', 'https://a.cz/1', 30), hist(2, 'Report Q4', 'https://a.cz/2', 0)],
      'report',
      null,
      NOW,
    )
    expect(r[0]?.id).toBe('h:2')
  })

  it('history matching an open tab is not shown twice', () => {
    const d = dedupe([tab(1, 'X', 'https://x.cz'), hist(1, 'X', 'https://x.cz')])
    expect(d).toHaveLength(1)
    expect(d[0]?.kind).toBe('tab')
  })

  it('500 history items: results within 50 ms', () => {
    const big = Array.from({ length: 500 }, (_, i) =>
      hist(i, `Stránka číslo ${i} o analytice a datech`, `https://example.com/p/${i}`, i % 30),
    )
    rank(big, 'warmup', null, NOW)
    const t0 = performance.now()
    rank(big, 'analyt', null, NOW)
    expect(performance.now() - t0).toBeLessThan(50)
  })
})

describe('recencyBoost', () => {
  it('decreases with age and is 0 for an unknown time', () => {
    expect(recencyBoost(undefined, NOW)).toBe(0)
    expect(recencyBoost(NOW, NOW)).toBeGreaterThan(recencyBoost(NOW - 14 * DAY, NOW))
  })
})

import { frequencyBoost, prefixBoost } from './matcher'

describe('prefix and frecency', () => {
  const h = (id: number, title: string, visits: number): ResultItem => ({
    id: `h:${id}`,
    kind: 'history',
    title,
    url: `https://x.cz/${id}`,
    lastUsed: NOW - 3 * DAY,
    visits,
  })
  it('a title starting with the query ranks above a match in the middle', () => {
    const r = rank([h(1, 'Digital hub', 1), h(2, 'GitHub', 1)], 'git', null, NOW)
    expect(r[0]?.title).toBe('GitHub')
  })
  it('prefixBoost: start > word start > none', () => {
    expect(prefixBoost('GitHub', 'git')).toBeGreaterThan(prefixBoost('My GitHub', 'git'))
    expect(prefixBoost('My GitHub', 'git')).toBeGreaterThan(prefixBoost('Digital', 'git'))
    expect(prefixBoost('Žluťoučký kůň', 'zlu')).toBeGreaterThan(0)
  })
  it('a more visited page wins on a match', () => {
    const r = rank([h(1, 'Report Q4', 1), h(2, 'Report Q4', 500)], 'report', null, NOW)
    expect(r[0]?.id).toBe('h:2')
    expect(frequencyBoost(0)).toBe(0)
    expect(frequencyBoost(1_000_000)).toBeLessThanOrEqual(0.08)
  })
  it('a closed tab suppresses the same page in history', () => {
    const closed: ResultItem = {
      id: 'c:1',
      kind: 'closed',
      title: 'X',
      url: 'https://x.cz/1',
      sessionId: 's',
    }
    const r = rank([closed, h(1, 'X', 3)], 'x', null, NOW)
    expect(r.map((x) => x.kind)).toEqual(['closed'])
  })
})

describe('windows', () => {
  const win = (id: number, title: string, keywords: string[] = []): ResultItem => ({
    id: `win:${id}`,
    kind: 'window',
    title,
    windowId: id,
    keywords,
  })
  it('windows come right after tabs and the @okna filter isolates them', () => {
    const items = [
      win(2, 'Okno 2 – Jira'),
      tab(1, 'Jira board', 'https://jira.example.com'),
      bm(1, 'Jira', 'https://jira.example.com/x'),
    ]
    expect(rank(items, '', null, NOW).map((i) => i.kind)).toEqual(['tab', 'window', 'bookmark'])
    expect(rank(items, '', 'window', NOW).map((i) => i.kind)).toEqual(['window'])
  })
  it('a window is found by the domain of its open tabs', () => {
    const items = [win(2, 'Okno 2 – Úvod', ['github.com']), win(3, 'Okno 3 – Mail', ['gmail.com'])]
    expect(rank(items, 'github', null, NOW)[0]?.id).toBe('win:2')
  })
})

describe('tab groups', () => {
  const group: ResultItem = {
    id: 'group:1',
    kind: 'group',
    title: 'Work',
    groupId: 1,
    keywords: ['mail.example.com', 'Inbox'],
  }
  const items = [
    bm(1, 'Work notes', 'https://notes.example.com'),
    group,
    tab(1, 'Workday', 'https://x.example'),
  ]

  it('groups come right after tabs', () => {
    expect(rank(items, 'work', null, NOW).map((r) => r.kind)).toEqual(['tab', 'group', 'bookmark'])
  })

  it('the @groups filter isolates groups and a group is found by its tabs', () => {
    expect(rank(items, 'inbox', 'group', NOW).map((r) => r.id)).toEqual(['group:1'])
  })
})
