import { describe, it, expect } from 'vitest'
import {
  caseShareText,
  caseSummary,
  partialNote,
  solveCells,
  totalCells,
  trackShareText,
  trackSummary,
} from './summary'
import type { SolvedData, SolveStats } from '../stores/progressStore'
import type { Track } from './types'

// Only the fields a summary reads
const track = (id: string, title: string, taskIds: string[]) =>
  ({ id, title, tasks: taskIds.map((tid, i) => ({ id: tid, number: i + 1 })) }) as unknown as Track

const solve = (stats: Partial<SolveStats> = {}): SolvedData => ({
  solved: true,
  clue: 'X',
  solvedAt: 'then',
  assisted: false,
  hintsUsed: 0,
  timeMs: 60_000,
  attempts: 1,
  ...stats,
})

const basic = track('basic', 'Field Analyst', ['a', 'b', 'c'])
const advanced = track('advanced', 'Threat Hunter', ['x'])

describe('trackSummary', () => {
  it('totals the solved tasks, in task order', () => {
    const s = trackSummary(basic, {
      c: solve({ timeMs: 30_000, attempts: 3, hintsUsed: 2, assisted: true }),
      a: solve(),
    })
    expect(s).toMatchObject({ title: 'Field Analyst', solved: 2, total: 3, assisted: 1 })
    expect(s.tasks.map((t) => t.number)).toEqual([1, 3])
    expect(totalCells(s)).toEqual({ time: '1:30', attempts: '4', hints: '2', assisted: '1' })
    expect(partialNote(s)).toBe('')
  })

  it('marks totals "at least" when older solves lack a number, and says which', () => {
    const old = solve()
    delete old.timeMs
    delete old.attempts
    const s = trackSummary(basic, { a: solve(), b: old })
    expect(totalCells(s)).toEqual({ time: '1:00+', attempts: '1+', hints: '0', assisted: '0' })
    expect(solveCells(old)).toEqual({ time: '—', attempts: '—', hints: '0', assisted: 'no' })
    expect(partialNote(s)).toBe(
      '+ Some tasks were solved before times and attempts were recorded, so totals are at least this.',
    )
  })

  it('ignores tasks that are saved but not solved, or not in the pack', () => {
    const s = trackSummary(basic, { a: { ...solve(), solved: false }, gone: solve() })
    expect(s.solved).toBe(0)
    expect(s.time).toEqual({ value: 0, partial: false })
  })
})

describe('caseSummary', () => {
  it('adds every track and the finale', () => {
    const s = caseSummary(
      [basic, advanced],
      { basic: { a: solve(), b: solve(), c: solve() }, advanced: { x: solve({ attempts: 2 }) } },
      { solvedAt: 'now', assisted: true, hintsUsed: 1, timeMs: 120_000, attempts: 4 },
    )
    expect(s).toMatchObject({ solved: 4, total: 4, assisted: 1 })
    expect(totalCells(s)).toEqual({ time: '6:00', attempts: '9', hints: '1', assisted: '1' })
    expect(s.tracks.map((t) => t.title)).toEqual(['Field Analyst', 'Threat Hunter'])
  })

  it('counts a finale saved before attempts were recorded as "at least"', () => {
    const s = caseSummary([advanced], { advanced: { x: solve() } }, { solvedAt: 'then', assisted: false, hintsUsed: 0 })
    expect(totalCells(s)).toMatchObject({ time: '1:00+', attempts: '1+' })
  })
})

describe('share text', () => {
  it('has totals only, with singular words for one', () => {
    const s = trackSummary(basic, { a: solve(), b: solve(), c: solve({ hintsUsed: 1, attempts: 2 }) })
    expect(trackShareText('The Nexus Breach', s, 'https://example.com/nexus-breach')).toBe(
      'Ghost User · The Nexus Breach · Field Analyst ✓ 3/3 · 3:00 · 4 attempts · 1 hint · 0 assisted · https://example.com/nexus-breach',
    )
  })

  it('keeps the "+" and plural for partial totals', () => {
    const old = solve()
    delete old.attempts
    const s = caseSummary([advanced], { advanced: { x: old } }, { ...solve(), attempts: 1 })
    expect(caseShareText('The Double Charge', s, 'https://example.com/')).toBe(
      'Ghost User · The Double Charge ✓ Case closed · 1/1 tasks · 2:00 · 1+ attempts · 0 hints · 0 assisted · https://example.com/',
    )
  })
})
