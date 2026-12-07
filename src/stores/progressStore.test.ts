import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useProgressStore, loadProgress, slugKeys, PROGRESS_VERSION, type TrackProgress } from './progressStore'
import { MemoryStorage } from '../test-utils/memoryStorage'

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage()
  setActivePinia(createPinia())
})

// Older saves may hold only part of today's solved data
const saved = (tracks: Record<string, Record<string, { solved: boolean }>>) => tracks as TrackProgress
const stored = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null')

describe('progressStore.resetTasks', () => {
  let store: ReturnType<typeof useProgressStore>
  const slugs = ['a', 'b', 'c', 'd', 'e']
  beforeEach(() => {
    store = useProgressStore()
    store.usePack('test-pack')
    slugs.forEach((id) => store.markSolved('basic', id))
    store.markSolved('advanced', 'x')
    store.markCaseSolved()
  })

  it('clears only the given tasks in that track ("reset progress to here")', () => {
    store.resetTasks('basic', slugs.slice(2))
    expect(slugs.map((id) => store.isSolved('basic', id))).toEqual([true, true, false, false, false])
    expect(store.isSolved('advanced', 'x')).toBe(true)
  })

  it('re-opens a solved case', () => {
    store.resetTasks('basic', ['e'])
    expect(store.caseSolved).toBe(false)
  })
})

describe('slug keys', () => {
  const pack = { tracks: [{ id: 'basic', tasks: [{ id: 'first' }, { id: 'second' }] }] }

  it('converts position keys saved by earlier versions to task slugs', () => {
    expect(slugKeys(saved({ basic: { 1: { solved: true }, 2: { solved: true }, 9: { solved: true } } }), pack)).toEqual(
      {
        basic: { first: { solved: true }, second: { solved: true } },
      },
    )
  })

  it('leaves slug keys alone', () => {
    const tracks = saved({ basic: { first: { solved: true } } })
    expect(slugKeys(tracks, pack)).toBe(tracks)
  })

  it('upgrades and re-saves when switching to a pack', () => {
    localStorage.setItem(
      'ghost-user:progress:p',
      JSON.stringify({ tracks: { basic: { 2: { solved: true } } }, caseSolved: false }),
    )
    const store = useProgressStore()
    store.usePack('p', pack)
    expect(store.isSolved('basic', 'second')).toBe(true)
    expect(stored('ghost-user:progress:p').tracks).toEqual({
      basic: { second: { solved: true } },
    })
  })
})

describe('per-pack progress', () => {
  it("keeps each pack's progress and case status separate", () => {
    const store = useProgressStore()
    store.usePack('pack-a')
    store.markSolved('basic', 'first')
    store.markCaseSolved()

    store.usePack('pack-b')
    expect(store.isSolved('basic', 'first')).toBe(false)
    expect(store.caseSolved).toBe(false)

    store.usePack('pack-a')
    expect(store.isSolved('basic', 'first')).toBe(true)
    expect(store.caseSolved).toBe(true)
  })

  it('migrates progress saved before packs existed into nexus-breach, once', () => {
    localStorage.setItem('sql_escape_progress_v1', JSON.stringify({ basic: { 1: { solved: true } } }))
    localStorage.setItem('ghost-case-solved', 'true')

    expect(loadProgress('nexus-breach')).toEqual({
      version: PROGRESS_VERSION,
      tracks: { basic: { 1: { solved: true } } },
      caseSolved: true,
    })
    expect(localStorage.getItem('sql_escape_progress_v1')).toBeNull()
    expect(localStorage.getItem('ghost-case-solved')).toBeNull()
    expect(stored('ghost-user:progress:nexus-breach').caseSolved).toBe(true)
  })

  it('does not give legacy progress to other packs', () => {
    localStorage.setItem('sql_escape_progress_v1', JSON.stringify({ basic: { 1: { solved: true } } }))
    expect(loadProgress('other-pack')).toEqual({ version: PROGRESS_VERSION, tracks: {}, caseSolved: false })
    expect(localStorage.getItem('sql_escape_progress_v1')).not.toBeNull()
  })
})

describe('saved-progress versions', () => {
  const pack = { tracks: [{ id: 'basic', tasks: [{ id: 'first' }, { id: 'second' }] }] }

  it('writes the current version with every save', () => {
    const store = useProgressStore()
    store.usePack('p', pack)
    store.markSolved('basic', 'first')
    expect(stored('ghost-user:progress:p').version).toBe(PROGRESS_VERSION)
  })

  it('upgrades an unversioned save once: slug keys, version, existing data kept', () => {
    const old = {
      tracks: { basic: { 1: { solved: true, clue: 'A', assisted: true, solvedAt: 'then' } } },
      caseSolved: true,
    }
    localStorage.setItem('ghost-user:progress:p', JSON.stringify(old))
    useProgressStore().usePack('p', pack)
    expect(stored('ghost-user:progress:p')).toEqual({
      version: PROGRESS_VERSION,
      tracks: { basic: { first: { solved: true, clue: 'A', assisted: true, solvedAt: 'then' } } },
      caseSolved: true,
    })
  })

  it('leaves an unversioned save alone when the pack is not known', () => {
    const old = JSON.stringify({ tracks: { basic: { 1: { solved: true } } }, caseSolved: false })
    localStorage.setItem('ghost-user:progress:p', old)
    useProgressStore().usePack('p')
    expect(localStorage.getItem('ghost-user:progress:p')).toBe(old)
  })

  it('does not convert digit-only slugs in a current save', () => {
    const current = { version: PROGRESS_VERSION, tracks: { basic: { 2024: { solved: true } } }, caseSolved: false }
    localStorage.setItem('ghost-user:progress:p', JSON.stringify(current))
    const store = useProgressStore()
    store.usePack('p', { tracks: [{ id: 'basic', tasks: [{ id: '2024' }] }] })
    expect(store.isSolved('basic', '2024')).toBe(true)
  })
})

describe('how tasks and the finale were solved', () => {
  it('saves hints used and whether the solution was shown', () => {
    const store = useProgressStore()
    store.usePack('p')
    store.markSolved('basic', 'first', { clue: 'A', hintsUsed: 2, assisted: false })
    expect(stored('ghost-user:progress:p').tracks.basic.first).toMatchObject({ hintsUsed: 2, assisted: false })
  })

  it("saves the finale's result and clears it on any reset", () => {
    const store = useProgressStore()
    store.usePack('p')
    store.markSolved('basic', 'first')
    store.markCaseSolved({ assisted: true, hintsUsed: 1 })
    expect(stored('ghost-user:progress:p').finale).toMatchObject({ assisted: true, hintsUsed: 1 })

    store.resetTasks('basic', ['first'])
    expect(store.caseSolved).toBe(false)
    expect(stored('ghost-user:progress:p').finale).toBeUndefined()

    store.markCaseSolved()
    store.reset('basic')
    expect(stored('ghost-user:progress:p').finale).toBeUndefined()
  })
})

describe('time spent', () => {
  let store: ReturnType<typeof useProgressStore>
  beforeEach(() => {
    store = useProgressStore()
    store.usePack('p')
  })

  it('keeps time on unsolved tasks until they are solved', () => {
    store.saveTimeSpent('basic', 'first', 42_000)
    expect(stored('ghost-user:progress:p').inProgress).toEqual({ tracks: { basic: { first: 42_000 } } })

    useProgressStore().usePack('other')
    useProgressStore().usePack('p')
    expect(store.timeSpent('basic', 'first')).toBe(42_000)

    store.markSolved('basic', 'first', { timeMs: 50_000 })
    expect(store.timeSpent('basic', 'first')).toBe(0)
    expect(stored('ghost-user:progress:p').tracks.basic.first.timeMs).toBe(50_000)
    expect(stored('ghost-user:progress:p').inProgress).toBeUndefined()
  })

  it("doesn't change a solved task's time, and drops time under a second", () => {
    store.markSolved('basic', 'first', { timeMs: 50_000 })
    store.saveTimeSpent('basic', 'first', 90_000)
    store.saveTimeSpent('basic', 'second', 400)
    expect(store.timeSpent('basic', 'first')).toBe(0)
    expect(store.timeSpent('basic', 'second')).toBe(0)
    expect(stored('ghost-user:progress:p').inProgress).toBeUndefined()
  })

  it('totals the known solve times in a track', () => {
    store.markSolved('basic', 'first', { timeMs: 50_000 })
    store.markSolved('basic', 'second') // solved before times were recorded
    store.markSolved('basic', 'third', { timeMs: 10_000 })
    store.markSolved('advanced', 'x', { timeMs: 99_000 })
    expect(store.trackTime('basic')).toBe(60_000)
    expect(store.getSolvedData('basic', 'second')).not.toHaveProperty('timeMs')
  })

  it('clears the times of reset tasks only', () => {
    store.markSolved('basic', 'first', { timeMs: 1000 })
    store.saveTimeSpent('basic', 'second', 5000)
    store.saveTimeSpent('basic', 'third', 5000)
    store.saveTimeSpent('advanced', 'x', 5000)
    store.resetTasks('basic', ['first', 'second'])
    expect(store.trackTime('basic')).toBe(0)
    expect(store.timeSpent('basic', 'second')).toBe(0)
    expect(store.timeSpent('basic', 'third')).toBe(5000)

    store.reset('basic')
    expect(store.timeSpent('basic', 'third')).toBe(0)
    expect(store.timeSpent('advanced', 'x')).toBe(5000)

    store.reset()
    expect(store.timeSpent('advanced', 'x')).toBe(0)
  })

  it("saves the finale's time with its result, and clears it on any reset", () => {
    store.saveFinaleTimeSpent(30_000)
    expect(store.finaleTimeSpent()).toBe(30_000)
    store.markCaseSolved({ timeMs: 45_000 })
    expect(store.finaleTimeSpent()).toBe(0)
    expect(stored('ghost-user:progress:p').finale.timeMs).toBe(45_000)

    store.saveFinaleTimeSpent(10_000)
    expect(store.finaleTimeSpent()).toBe(0)

    store.reset('basic')
    store.saveFinaleTimeSpent(10_000)
    store.reset('basic')
    expect(store.finaleTimeSpent()).toBe(0)
  })

  it('upgrades a version 1 save without inventing times', () => {
    const v1 = {
      version: 1,
      tracks: { basic: { first: { solved: true, clue: 'A', assisted: false, hintsUsed: 1, solvedAt: 'then' } } },
      caseSolved: false,
    }
    localStorage.setItem('ghost-user:progress:v1', JSON.stringify(v1))
    store.usePack('v1', { tracks: [{ id: 'basic', tasks: [{ id: 'first' }] }] })
    expect(stored('ghost-user:progress:v1')).toEqual({ ...v1, version: PROGRESS_VERSION })
    expect(store.trackTime('basic')).toBe(0)
  })
})

describe('attempts', () => {
  let store: ReturnType<typeof useProgressStore>
  beforeEach(() => {
    store = useProgressStore()
    store.usePack('p')
  })

  it('keeps the count on an unsolved task across visits, and saves it with the solve', () => {
    expect(store.addAttempt('basic', 'first')).toBe(1)
    expect(store.addAttempt('basic', 'first')).toBe(2)
    useProgressStore().usePack('other')
    useProgressStore().usePack('p')
    expect(store.attemptsSoFar('basic', 'first')).toBe(2)

    expect(store.addAttempt('basic', 'first')).toBe(3)
    store.markSolved('basic', 'first', { attempts: store.attemptsSoFar('basic', 'first') })
    expect(store.getSolvedData('basic', 'first')?.attempts).toBe(3)
    expect(store.attemptsSoFar('basic', 'first')).toBe(0)
    expect(stored('ghost-user:progress:p').inProgress).toBeUndefined()
  })

  it("doesn't count answers on a solved task", () => {
    store.markSolved('basic', 'first', { attempts: 1 })
    expect(store.addAttempt('basic', 'first')).toBe(0)
    expect(store.getSolvedData('basic', 'first')?.attempts).toBe(1)
  })

  it('saves attempts on their own, without times', () => {
    store.addAttempt('basic', 'first')
    expect(stored('ghost-user:progress:p').inProgress).toEqual({
      tracks: {},
      attempts: { tracks: { basic: { first: 1 } } },
    })
  })

  it('clears the attempts of reset tasks only', () => {
    store.addAttempt('basic', 'first')
    store.addAttempt('basic', 'second')
    store.addAttempt('advanced', 'x')
    store.resetTasks('basic', ['first'])
    expect(store.attemptsSoFar('basic', 'first')).toBe(0)
    expect(store.attemptsSoFar('basic', 'second')).toBe(1)

    store.reset('basic')
    expect(store.attemptsSoFar('basic', 'second')).toBe(0)
    expect(store.attemptsSoFar('advanced', 'x')).toBe(1)

    store.reset()
    expect(store.attemptsSoFar('advanced', 'x')).toBe(0)
    expect(stored('ghost-user:progress:p').inProgress).toBeUndefined()
  })

  it("saves the finale's attempts with its result, and clears them on any reset", () => {
    store.addFinaleAttempt()
    expect(store.addFinaleAttempt()).toBe(2)
    store.markCaseSolved({ attempts: store.finaleAttemptsSoFar() })
    expect(stored('ghost-user:progress:p').finale.attempts).toBe(2)
    expect(store.finaleAttemptsSoFar()).toBe(0)
    expect(store.addFinaleAttempt()).toBe(0)

    store.reset('basic')
    store.addFinaleAttempt()
    store.reset('basic')
    expect(store.finaleAttemptsSoFar()).toBe(0)
  })

  it('upgrades a version 2 save without inventing attempts', () => {
    const v2 = {
      version: 2,
      tracks: {
        basic: { first: { solved: true, clue: 'A', assisted: false, hintsUsed: 0, solvedAt: 'then', timeMs: 5 } },
      },
      caseSolved: false,
      inProgress: { tracks: { basic: { second: 3000 } } },
    }
    localStorage.setItem('ghost-user:progress:v2', JSON.stringify(v2))
    store.usePack('v2', { tracks: [{ id: 'basic', tasks: [{ id: 'first' }, { id: 'second' }] }] })
    expect(stored('ghost-user:progress:v2')).toEqual({ ...v2, version: 3 })
    expect(store.getSolvedData('basic', 'first')).not.toHaveProperty('attempts')
  })
})
