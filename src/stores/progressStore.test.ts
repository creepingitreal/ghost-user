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
