import { describe, expect, it } from 'vitest'
import { emojiQuery, emojiReady, emojiSearch, loadEmoji } from './emoji'

describe('emoji lazy loading', () => {
  it('returns nothing until the data is loaded, then finds emoji', async () => {
    expect(emojiReady()).toBe(false)
    expect(emojiSearch('heart')).toEqual([])
    await loadEmoji()
    expect(emojiReady()).toBe(true)
    expect(emojiSearch('heart')[0]?.emoji).toBe('❤️')
  })

  it('loads the data only once', async () => {
    expect(loadEmoji()).toBe(loadEmoji())
  })
})

describe('emojiQuery', () => {
  it('recognizes the `:` and `emoji` prefixes', () => {
    expect(emojiQuery(':heart')).toBe('heart')
    expect(emojiQuery('emoji palec')).toBe('palec')
    expect(emojiQuery('emoji')).toBe('')
    expect(emojiQuery('emojis')).toBeNull()
    expect(emojiQuery('heart')).toBeNull()
  })
})
