import { describe, expect, it } from 'vitest'
import { nextFilter, parseQuery } from './prefix'

describe('parseQuery', () => {
  it('without a prefix returns the whole text', () => {
    expect(parseQuery('jira board')).toMatchObject({ filter: null, text: 'jira board' })
  })
  it('Czech and English aliases', () => {
    expect(parseQuery('@panely foo')).toMatchObject({ filter: 'tab', text: 'foo' })
    expect(parseQuery('@tabs foo')).toMatchObject({ filter: 'tab', text: 'foo' })
    expect(parseQuery('@okna foo')).toMatchObject({ filter: 'window', text: 'foo' })
    expect(parseQuery('@windows foo')).toMatchObject({ filter: 'window', text: 'foo' })
    expect(parseQuery('@záložky foo')).toMatchObject({ filter: 'bookmark', text: 'foo' })
    expect(parseQuery('@bookmarks foo')).toMatchObject({ filter: 'bookmark', text: 'foo' })
    expect(parseQuery('@historie foo')).toMatchObject({ filter: 'history', text: 'foo' })
    expect(parseQuery('@příkazy foo')).toMatchObject({ filter: 'action', text: 'foo' })
    expect(parseQuery('@actions foo')).toMatchObject({ filter: 'action', text: 'foo' })
  })
  it('group aliases', () => {
    expect(parseQuery('@skupiny práce').filter).toBe('group')
    expect(parseQuery('@groups work').filter).toBe('group')
  })

  it('ignores case and diacritics', () => {
    expect(parseQuery('@ZALOZKY x').filter).toBe('bookmark')
    expect(parseQuery('@Příkazy x').filter).toBe('action')
  })
  it('a prefix alone = empty text', () => {
    expect(parseQuery('@historie')).toMatchObject({ filter: 'history', text: '' })
    expect(parseQuery('@historie ')).toMatchObject({ filter: 'history', text: '' })
  })
  it('an unknown or partial prefix stays text', () => {
    expect(parseQuery('@pan')).toMatchObject({ filter: null, text: '@pan' })
    expect(parseQuery('mail@example.com')).toMatchObject({ filter: null, text: 'mail@example.com' })
  })
})

describe('nextFilter', () => {
  it('cycles and returns to All', () => {
    let f = nextFilter(null)
    expect(f).toBe('tab')
    expect(nextFilter(f)).toBe('group')
    f = nextFilter(f)
    f = nextFilter(f)
    f = nextFilter(f)
    f = nextFilter(f)
    f = nextFilter(f)
    f = nextFilter(f)
    expect(f).toBe('action')
    expect(nextFilter(f)).toBeNull()
  })
})

describe('search engines and closed tabs', () => {
  it('@yt foo → YouTube + text', () => {
    const p = parseQuery('@yt kočky')
    expect(p.engine?.id).toBe('youtube')
    expect(p.filter).toBeNull()
    expect(p.text).toBe('kočky')
  })
  it('@gh without text is an engine with empty text', () => {
    expect(parseQuery('@gh').engine?.id).toBe('github')
    expect(parseQuery('@gh').text).toBe('')
  })
  it('@zavřené is a filter, not an engine', () => {
    expect(parseQuery('@zavřené x').filter).toBe('closed')
    expect(parseQuery('@closed x').engine).toBeNull()
  })
  it('filters take precedence over engines', () => {
    expect(parseQuery('@tabs x').filter).toBe('tab')
  })
})
