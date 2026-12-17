import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, normalizeSettings } from './settings'

describe('normalizeSettings', () => {
  it('invalid input → default settings', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(normalizeSettings('x')).toEqual(DEFAULT_SETTINGS)
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS)
  })
  it('clamps numbers to the allowed range', () => {
    const s = normalizeSettings({ historyDays: 9999, historyMax: -5, vatRate: 250 })
    expect(s.historyDays).toBe(365)
    expect(s.historyMax).toBe(10)
    expect(s.vatRate).toBe(100)
  })
  it('accepts only booleans, otherwise default', () => {
    const s = normalizeSettings({
      prefillSelection: 'ano',
      quick: false,
      sources: { history: false },
    })
    expect(s.prefillSelection).toBe(true)
    expect(s.quick).toBe(false)
    expect(s.sources.history).toBe(false)
    expect(s.sources.tab).toBe(true)
  })
  it('search engines: cleans aliases and drops invalid ones', () => {
    const s = normalizeSettings({
      engines: [
        {
          id: 'seznam',
          name: 'Seznam',
          aliases: ['@Sz', ' seznam '],
          url: 'https://search.seznam.cz/?q=%s',
        },
        { id: 'bad', name: 'No alias', aliases: [], url: 'https://x.cz/?q=%s' },
        { id: 'js', name: 'JS', aliases: ['js'], url: 'javascript:alert(%s)' },
        { id: 'dup', name: 'Dup', aliases: ['sz'], url: 'https://d.cz/?q=%s' },
      ],
      defaultEngine: 'seznam',
    })
    expect(s.engines.map((e) => e.id)).toEqual(['seznam'])
    expect(s.engines[0]?.aliases).toEqual(['sz', 'seznam'])
    expect(s.defaultEngine).toBe('seznam')
  })
  it('quick links (URL without %s) are kept but cannot be the default engine', () => {
    const s = normalizeSettings({
      engines: [
        { id: 'jira', name: 'Jira', aliases: ['jira'], url: 'https://jira.example.com/' },
        { id: 'ddg', name: 'DDG', aliases: ['d'], url: 'https://duckduckgo.com/?q=%s' },
      ],
      defaultEngine: 'jira',
    })
    expect(s.engines.map((e) => e.id)).toEqual(['jira', 'ddg'])
    expect(s.defaultEngine).toBe('ddg')
  })
  it('only quick links → Google is added as the search engine', () => {
    const s = normalizeSettings({
      engines: [{ id: 'mail', name: 'Mail', aliases: ['mail', 'g'], url: 'https://mail.example/' }],
    })
    expect(s.engines.map((e) => e.id)).toEqual(['mail', 'google'])
    expect(s.engines[1]?.aliases).toEqual(['google'])
    expect(s.defaultEngine).toBe('google')
  })
  it('empty engine list → defaults; unknown defaultEngine → google', () => {
    const s = normalizeSettings({ engines: [], defaultEngine: 'neexistuje' })
    expect(s.engines).toEqual(DEFAULT_SETTINGS.engines)
    expect(s.defaultEngine).toBe('google')
  })
  it('currency must have 3 letters', () => {
    expect(normalizeSettings({ baseCurrency: 'eur' }).baseCurrency).toBe('EUR')
    expect(normalizeSettings({ baseCurrency: 'euro' }).baseCurrency).toBe('CZK')
  })
  it('is idempotent', () => {
    const once = normalizeSettings({ historyDays: 14, quick: false })
    expect(normalizeSettings(once)).toEqual(once)
  })
})
