import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installChromeMock, type ChromeMock } from '../test/chromeMock'
import { STATIC_RATES } from '../shared/cnb'
import { DEFAULT_SETTINGS } from '../shared/settings'
import { getRates, refreshRates } from './rates'

const CNB_TEXT = `26.11.2026 #228
země|měna|množství|kód|kurz
USA|dolar|1|USD|21,500
EMU|euro|1|EUR|24,300
`

let chromeMock: ChromeMock
const fetchMock = vi.fn()

beforeEach(() => {
  chromeMock = installChromeMock()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('refreshRates', () => {
  it('downloads, parses and stores the rates', async () => {
    fetchMock.mockResolvedValue(new Response(CNB_TEXT))
    const r = await refreshRates(true)
    expect(r?.rates.USD).toBe(21.5)
    expect(r?.date).toBe('2026-11-26')
    expect(chromeMock.storage.local.dump()['cp-rates']).toBeDefined()
  })

  it('keeps the stored rates when the request fails', async () => {
    fetchMock.mockResolvedValue(new Response(CNB_TEXT))
    const first = await refreshRates(true)
    fetchMock.mockRejectedValue(new TypeError('no permission'))
    expect(await refreshRates(true)).toEqual(first)
  })

  it('does not download again while the stored rates are fresh', async () => {
    fetchMock.mockResolvedValue(new Response(CNB_TEXT))
    await refreshRates(true)
    await refreshRates()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('ignores an unparsable response', async () => {
    fetchMock.mockResolvedValue(new Response('garbage'))
    expect(await refreshRates(true)).toBeUndefined()
  })
})

describe('getRates', () => {
  it('uses static rates when live rates are off', async () => {
    const r = await getRates({ ...DEFAULT_SETTINGS, liveRates: false })
    expect(r.rates).toBe(STATIC_RATES)
    expect(r.note).toBe('ratesStatic')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('uses stored CNB rates when live rates are on', async () => {
    fetchMock.mockResolvedValue(new Response(CNB_TEXT))
    await refreshRates(true)
    const r = await getRates({ ...DEFAULT_SETTINGS, liveRates: true })
    expect(r.rates.USD).toBe(21.5)
    expect(r.note).toBe('ratesCnb(26. 11. 2026)')
  })
})
