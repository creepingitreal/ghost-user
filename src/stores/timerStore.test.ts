import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTimerStore, formatTime } from './timerStore'

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})
afterEach(() => {
  vi.useRealTimers()
})

describe('formatTime', () => {
  it('shows minutes and seconds, minutes counting past an hour', () => {
    expect(formatTime(0)).toBe('0:00')
    expect(formatTime(75_900)).toBe('1:15')
    expect(formatTime(3_725_000)).toBe('62:05')
  })
})

describe('timerStore', () => {
  it('counts only while running', () => {
    const timer = useTimerStore()
    timer.start()
    vi.advanceTimersByTime(3000)
    expect(timer.elapsedMs).toBe(3000)
    timer.pause()
    vi.advanceTimersByTime(5000)
    expect(timer.elapsedMs).toBe(3000)
    timer.start()
    vi.advanceTimersByTime(2000)
    expect(timer.elapsedMs).toBe(5000)
  })

  it('continues from a given time, and resets to 0', () => {
    const timer = useTimerStore()
    timer.start(60_000)
    vi.advanceTimersByTime(1000)
    expect(timer.elapsedMs).toBe(61_000)
    timer.reset()
    expect(timer.running).toBe(false)
    expect(timer.elapsedMs).toBe(0)
  })
})
