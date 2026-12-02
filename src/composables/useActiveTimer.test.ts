import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { effectScope } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useActiveTimer } from './useActiveTimer'
import { useTimerStore } from '../stores/timerStore'

// Just enough of a browser: visibility events on document, pagehide on window
const doc = Object.assign(new EventTarget(), { hidden: false })
const setHidden = (hidden: boolean) => {
  doc.hidden = hidden
  doc.dispatchEvent(new Event('visibilitychange'))
}

let scope: ReturnType<typeof effectScope>
let activeTimer: ReturnType<typeof useActiveTimer>

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', doc)
  vi.stubGlobal('window', new EventTarget())
  doc.hidden = false
  setActivePinia(createPinia())
  scope = effectScope()
  activeTimer = scope.run(() => useActiveTimer())!
})
afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('useActiveTimer', () => {
  it('continues from the saved time and pauses (saving) while the tab is hidden', () => {
    const save = vi.fn()
    activeTimer.begin(10_000, save)
    vi.advanceTimersByTime(2000)
    setHidden(true)
    expect(save).toHaveBeenLastCalledWith(12_000)
    vi.advanceTimersByTime(60_000)
    setHidden(false)
    vi.advanceTimersByTime(1000)
    expect(useTimerStore().elapsedMs).toBe(13_000)
  })

  it('saves on page close or reload', () => {
    const save = vi.fn()
    activeTimer.begin(0, save)
    vi.advanceTimersByTime(4000)
    window.dispatchEvent(new Event('pagehide'))
    expect(save).toHaveBeenLastCalledWith(4000)
  })

  it("saves the previous task's time when switching to another", () => {
    const first = vi.fn()
    const second = vi.fn()
    activeTimer.begin(0, first)
    vi.advanceTimersByTime(5000)
    activeTimer.begin(1000, second)
    expect(first).toHaveBeenLastCalledWith(5000)
    vi.advanceTimersByTime(1000)
    expect(useTimerStore().elapsedMs).toBe(2000)
  })

  it('returns the time on finish without saving, then stops timing', () => {
    const save = vi.fn()
    activeTimer.begin(0, save)
    vi.advanceTimersByTime(7000)
    expect(activeTimer.finish()).toBe(7000)
    expect(activeTimer.timing.value).toBe(false)
    setHidden(true)
    expect(save).not.toHaveBeenCalled()
  })

  it('saves when its page is left', () => {
    const save = vi.fn()
    activeTimer.begin(0, save)
    vi.advanceTimersByTime(3000)
    scope.stop()
    expect(save).toHaveBeenLastCalledWith(3000)
  })

  it('starts paused when the tab is hidden', () => {
    doc.hidden = true
    activeTimer.begin(0, vi.fn())
    vi.advanceTimersByTime(5000)
    expect(useTimerStore().elapsedMs).toBe(0)
  })
})
