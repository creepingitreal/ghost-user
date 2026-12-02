import { onScopeDispose, ref } from 'vue'
import { useTimerStore } from '../stores/timerStore'

/**
 * Times one thing at a time (a task or the finale), counting only while its page
 * is open and the browser tab is visible. The time so far is saved through the
 * `save` callback whenever counting pauses: tab hidden, page closed or reloaded,
 * switching to something else, or leaving the page.
 */
export function useActiveTimer() {
  const timer = useTimerStore()
  /** Whether something is being timed (false on solved tasks). */
  const timing = ref(false)
  let save: ((ms: number) => void) | null = null

  /** Save the time so far for whatever is being timed, and pause. */
  function persist() {
    if (!timing.value) return
    timer.pause()
    save?.(timer.elapsedMs)
  }

  /** Save the current thing's time, then time another, continuing from `fromMs`. */
  function begin(fromMs: number, onSave: (ms: number) => void) {
    persist()
    save = onSave
    timing.value = true
    timer.start(fromMs)
    if (document.hidden) timer.pause()
  }

  /** Stop timing without saving; returns the time counted. */
  function finish(): number {
    timer.pause()
    const ms = timer.elapsedMs
    timing.value = false
    save = null
    timer.reset()
    return ms
  }

  /** Save the current thing's time and stop timing (e.g. moving to a solved task). */
  function stop() {
    persist()
    finish()
  }

  /** Drop the time counted so far and keep timing from 0:00 (after a reset). */
  function restart() {
    if (timing.value) timer.start(0)
  }

  function onVisibility() {
    if (document.hidden) persist()
    else if (timing.value) timer.start()
  }

  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', persist)
  onScopeDispose(() => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', persist)
    stop()
  })

  return { timing, begin, finish, stop, restart }
}
