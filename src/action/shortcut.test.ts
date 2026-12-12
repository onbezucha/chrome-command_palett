import { describe, expect, it } from 'vitest'
import { parseShortcut } from './shortcut'

describe('parseShortcut', () => {
  it('splits Windows/Linux shortcuts by +', () => {
    expect(parseShortcut('Ctrl+Shift+K')).toEqual(['Ctrl', 'Shift', 'K'])
  })
  it('splits Mac symbols into single keys', () => {
    expect(parseShortcut('⌥K')).toEqual(['⌥', 'K'])
    expect(parseShortcut('⌘⇧K')).toEqual(['⌘', '⇧', 'K'])
  })
  it('returns an empty list for no shortcut', () => {
    expect(parseShortcut('')).toEqual([])
  })
})
