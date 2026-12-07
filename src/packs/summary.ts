// Results summaries for the track-complete and victory screens, and the text
// players copy to share them. Totals count what's known: solves saved before a
// number was recorded make the total "at least" (shown with a "+").
import { formatTime } from '../stores/timerStore'
import type { SolvedData, SolveStats } from '../stores/progressStore'
import type { Track } from './types'

/** A sum over solves, `partial` when some solves didn't record the number. */
export interface Total {
  value: number
  partial: boolean
}

export interface Totals {
  time: Total
  attempts: Total
  hints: Total
  assisted: number
}

export interface TrackSummary extends Totals {
  title: string
  solved: number
  total: number
  /** Solved tasks, in order. */
  tasks: { number: number; stats: SolveStats }[]
}

export interface CaseSummary extends Totals {
  tracks: TrackSummary[]
  finale?: SolveStats
  solved: number
  total: number
}

/** Add up solves' time, attempts, hints and assisted. */
export function totals(solves: SolveStats[]): Totals {
  const sum = (key: 'timeMs' | 'attempts' | 'hintsUsed'): Total => ({
    value: solves.reduce((n, s) => n + (s[key] ?? 0), 0),
    partial: solves.some((s) => s[key] === undefined),
  })
  return {
    time: sum('timeMs'),
    attempts: sum('attempts'),
    hints: sum('hintsUsed'),
    assisted: solves.filter((s) => s.assisted).length,
  }
}

export function trackSummary(track: Track, saved: Record<string, SolvedData> = {}): TrackSummary {
  const tasks = track.tasks.flatMap((t) => (saved[t.id]?.solved ? [{ number: t.number, stats: saved[t.id] }] : []))
  return {
    title: track.title,
    solved: tasks.length,
    total: track.tasks.length,
    tasks,
    ...totals(tasks.map((t) => t.stats)),
  }
}

/** Every track, plus the finale once it's solved; totals include the finale. */
export function caseSummary(
  tracks: Track[],
  saved: Record<string, Record<string, SolvedData>>,
  finale?: SolveStats,
): CaseSummary {
  const summaries = tracks.map((t) => trackSummary(t, saved[t.id]))
  const solves = [...summaries.flatMap((s) => s.tasks.map((t) => t.stats)), ...(finale ? [finale] : [])]
  return {
    tracks: summaries,
    ...(finale && { finale }),
    solved: summaries.reduce((n, s) => n + s.solved, 0),
    total: summaries.reduce((n, s) => n + s.total, 0),
    ...totals(solves),
  }
}

const plus = (t: Total) => (t.partial ? '+' : '')

export const formatTotalTime = (t: Total) => `${formatTime(t.value)}${plus(t)}`
export const formatTotalCount = (t: Total) => `${t.value}${plus(t)}`

/** One solve's cells; "—" where the number wasn't recorded. */
export function solveCells(s: SolveStats) {
  return {
    time: s.timeMs === undefined ? '—' : formatTime(s.timeMs),
    attempts: s.attempts === undefined ? '—' : String(s.attempts),
    hints: s.hintsUsed === undefined ? '—' : String(s.hintsUsed),
    assisted: s.assisted ? 'yes' : 'no',
  }
}

export function totalCells(t: Totals) {
  return {
    time: formatTotalTime(t.time),
    attempts: formatTotalCount(t.attempts),
    hints: formatTotalCount(t.hints),
    assisted: String(t.assisted),
  }
}

/** A note for totals that are "at least", or '' when everything was recorded. */
export function partialNote(t: Totals): string {
  const missing = [t.time.partial && 'times', t.attempts.partial && 'attempts', t.hints.partial && 'hints'].filter(
    Boolean,
  )
  if (!missing.length) return ''
  const list = missing.length > 1 ? `${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}` : missing[0]
  return `+ Some tasks were solved before ${list} were recorded, so totals are at least this.`
}

const count = (t: Total, word: string) => `${formatTotalCount(t)} ${word}${t.value === 1 && !t.partial ? '' : 's'}`

function statsText(t: Totals): string {
  return [formatTotalTime(t.time), count(t.attempts, 'attempt'), count(t.hints, 'hint'), `${t.assisted} assisted`].join(
    ' · ',
  )
}

/** Totals only: no answers or clues, so it's safe to share. */
export function trackShareText(caseTitle: string, s: TrackSummary, url: string): string {
  return `Ghost User · ${caseTitle} · ${s.title} ✓ ${s.solved}/${s.total} · ${statsText(s)} · ${url}`
}

export function caseShareText(caseTitle: string, s: CaseSummary, url: string): string {
  return `Ghost User · ${caseTitle} ✓ Case closed · ${s.solved}/${s.total} tasks · ${statsText(s)} · ${url}`
}
