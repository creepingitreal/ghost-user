import { defineStore } from 'pinia'

/** "m:ss", e.g. 75 seconds → "1:15". Minutes keep counting past an hour. */
export function formatTime(ms: number): string {
  const s = Math.floor(Math.max(0, ms) / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * One stopwatch for whatever is being timed right now (a task or the finale).
 * It only counts; what to time, and saving, is up to `useActiveTimer`.
 */
export const useTimerStore = defineStore('timer', {
  state: () => ({
    /** Time counted before the current run. */
    baseMs: 0,
    /** When the current run started, or null while paused. */
    startedAt: null as number | null,
    /** Updated every second so `elapsedMs` re-renders. */
    now: Date.now(),
    intervalId: undefined as ReturnType<typeof setInterval> | undefined,
  }),

  getters: {
    running: (state) => state.startedAt !== null,
    elapsedMs: (state) => state.baseMs + (state.startedAt === null ? 0 : Math.max(0, state.now - state.startedAt)),
  },

  actions: {
    /** Start (or keep) counting; `fromMs` sets the time to count on from. */
    start(fromMs?: number) {
      if (fromMs !== undefined) {
        this.pause()
        this.baseMs = fromMs
      }
      if (this.running) return
      this.now = this.startedAt = Date.now()
      this.intervalId = setInterval(() => {
        this.now = Date.now()
      }, 1000)
    },

    pause() {
      if (this.startedAt === null) return
      this.now = Date.now()
      this.baseMs = this.elapsedMs
      this.startedAt = null
      clearInterval(this.intervalId)
      this.intervalId = undefined
    },

    reset() {
      this.pause()
      this.baseMs = 0
    },
  },
})
