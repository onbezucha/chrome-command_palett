import { describe, expect, it } from 'vitest'
import { findDuplicateTabIds, otherTabIds } from './tabActions'

describe('findDuplicateTabIds', () => {
  it('keeps the first tab, the rest are duplicates', () => {
    const ids = findDuplicateTabIds([
      { id: 1, url: 'https://a.cz/x' },
      { id: 2, url: 'https://a.cz/x' },
      { id: 3, url: 'https://b.cz' },
    ])
    expect(ids).toEqual([2])
  })
  it('ignores the trailing slash but distinguishes #hash', () => {
    expect(
      findDuplicateTabIds([
        { id: 1, url: 'https://a.cz/' },
        { id: 2, url: 'https://a.cz' },
      ]),
    ).toEqual([2])
    expect(
      findDuplicateTabIds([
        { id: 1, url: 'https://mail.example.com/#inbox' },
        { id: 2, url: 'https://mail.example.com/#sent' },
      ]),
    ).toEqual([])
  })
  it('prefers the active and pinned tab', () => {
    expect(
      findDuplicateTabIds([
        { id: 1, url: 'https://a.cz' },
        { id: 2, url: 'https://a.cz', active: true },
      ]),
    ).toEqual([1])
    expect(
      findDuplicateTabIds([
        { id: 1, url: 'https://a.cz' },
        { id: 2, url: 'https://a.cz', pinned: true },
      ]),
    ).toEqual([1])
  })
  it('query is distinguished (different pages)', () => {
    expect(
      findDuplicateTabIds([
        { id: 1, url: 'https://a.cz/?q=1' },
        { id: 2, url: 'https://a.cz/?q=2' },
      ]),
    ).toEqual([])
  })
})

describe('otherTabIds', () => {
  it('everything except the kept and pinned tabs', () => {
    expect(otherTabIds([{ id: 1 }, { id: 2, pinned: true }, { id: 3 }, { id: 4 }], 3)).toEqual([
      1, 4,
    ])
  })
})
