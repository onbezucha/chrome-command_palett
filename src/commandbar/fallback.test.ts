import { describe, expect, it } from 'vitest'
import { resolveFallback } from './fallback'

describe('resolveFallback', () => {
  it('recognizes a URL with a scheme', () => {
    expect(resolveFallback('https://example.com/a?b=1')).toEqual({
      kind: 'url',
      url: 'https://example.com/a?b=1',
    })
  })
  it('adds https to a domain', () => {
    expect(resolveFallback('etnetera.cz')).toEqual({
      kind: 'url',
      url: 'https://etnetera.cz',
    })
    expect(resolveFallback('activate.etnetera.cz/sluzby')).toEqual({
      kind: 'url',
      url: 'https://activate.etnetera.cz/sluzby',
    })
    expect(resolveFallback('localhost:5173')).toEqual({
      kind: 'url',
      url: 'https://localhost:5173',
    })
  })
  it('text with a space or without a TLD is a search', () => {
    expect(resolveFallback('jak nastavit ga4')).toEqual({
      kind: 'search',
      text: 'jak nastavit ga4',
    })
    expect(resolveFallback('ga4')).toEqual({ kind: 'search', text: 'ga4' })
    expect(resolveFallback('foo. bar')).toEqual({
      kind: 'search',
      text: 'foo. bar',
    })
  })
  it('file names are not websites', () => {
    expect(resolveFallback('README.md')).toEqual({
      kind: 'search',
      text: 'README.md',
    })
    expect(resolveFallback('index.js')).toEqual({
      kind: 'search',
      text: 'index.js',
    })
    expect(resolveFallback('example.com')).toEqual({
      kind: 'url',
      url: 'https://example.com',
    })
  })
})
