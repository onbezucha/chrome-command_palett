import { describe, expect, it } from 'vitest'
import { isOpenableUrl } from './url'

describe('isOpenableUrl', () => {
  it('allows regular browsing schemes', () => {
    for (const url of [
      'https://example.com/a?b=1#c',
      'http://localhost:5173',
      'file:///tmp/a.txt',
      'chrome://extensions',
      'chrome-extension://abc/page.html',
      'about:blank',
    ]) {
      expect(isOpenableUrl(url)).toBe(true)
    }
  })

  it('rejects script-like and malformed URLs', () => {
    for (const url of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'blob:https://example.com/x',
      'vbscript:x',
      'example.com',
      '',
    ]) {
      expect(isOpenableUrl(url)).toBe(false)
    }
  })
})
