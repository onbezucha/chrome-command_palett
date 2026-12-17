import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installChromeMock, type ChromeMock } from '../test/chromeMock'
import { cancelTimer, listTimers, onAlarm, startTimer } from './timers'

let chromeMock: ChromeMock

const alarm = (name: string, scheduledTime: number): chrome.alarms.Alarm => ({
  name,
  scheduledTime,
  persistAcrossSessions: false,
})

beforeEach(() => {
  chromeMock = installChromeMock()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 0, 1, 12, 0, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('timers', () => {
  it('starts a timer with an alarm and lists it', async () => {
    await startTimer(60_000, 'Tea')
    const timer = (await listTimers())[0]!
    expect(timer.label).toBe('Tea')
    expect(timer.at).toBe(Date.now() + 60_000)
    expect(chromeMock.alarms.create).toHaveBeenCalledWith(`timer:${timer.id}`, {
      when: timer.at,
    })
  })

  it('cancels a timer and clears its alarm', async () => {
    await startTimer(60_000, 'A')
    await startTimer(120_000, 'B')
    const a = (await listTimers())[0]!
    await cancelTimer(a.id)
    expect((await listTimers()).map((t) => t.label)).toEqual(['B'])
    expect(chromeMock.alarms.clear).toHaveBeenCalledWith(`timer:${a.id}`)
  })

  it('does not list timers that already fired', async () => {
    await startTimer(60_000, 'Past')
    vi.advanceTimersByTime(61_000)
    expect(await listTimers()).toEqual([])
  })

  it('shows a notification and removes the timer when the alarm fires', async () => {
    await startTimer(60_000, 'Pasta')
    const timer = (await listTimers())[0]!
    await onAlarm(alarm(`timer:${timer.id}`, timer.at))
    expect(chromeMock.notifications.create).toHaveBeenCalledWith(
      `timer:${timer.id}`,
      expect.objectContaining({ message: 'Pasta', title: 'timerDoneTitle' }),
    )
    expect(await listTimers()).toEqual([])
  })

  it('ignores alarms that are not timers', async () => {
    await onAlarm(alarm('something-else', 0))
    expect(chromeMock.notifications.create).not.toHaveBeenCalled()
  })
})
