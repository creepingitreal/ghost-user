import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useProgressStore, loadProgress, slugKeys } from './progressStore.js'

// Minimal localStorage for the Node test environment
beforeEach(() => {
    const data = new Map()
    globalThis.localStorage = {
        getItem: k => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => data.set(k, String(v)),
        removeItem: k => data.delete(k),
    }
    setActivePinia(createPinia())
})

describe('progressStore.resetTasks', () => {
    let store
    const slugs = ['a', 'b', 'c', 'd', 'e']
    beforeEach(() => {
        store = useProgressStore()
        store.usePack('test-pack')
        slugs.forEach(id => store.markSolved('basic', id))
        store.markSolved('advanced', 'x')
        store.markCaseSolved()
    })

    it('clears only the given tasks in that track ("reset progress to here")', () => {
        store.resetTasks('basic', slugs.slice(2))
        expect(slugs.map(id => store.isSolved('basic', id))).toEqual([true, true, false, false, false])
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
        expect(slugKeys({ basic: { 1: { solved: true }, 2: { solved: true }, 9: { solved: true } } }, pack))
            .toEqual({ basic: { first: { solved: true }, second: { solved: true } } })
    })

    it('leaves slug keys alone', () => {
        const tracks = { basic: { first: { solved: true } } }
        expect(slugKeys(tracks, pack)).toBe(tracks)
    })

    it('upgrades and re-saves when switching to a pack', () => {
        localStorage.setItem('ghost-user:progress:p', JSON.stringify({ tracks: { basic: { 2: { solved: true } } }, caseSolved: false }))
        const store = useProgressStore()
        store.usePack('p', pack)
        expect(store.isSolved('basic', 'second')).toBe(true)
        expect(JSON.parse(localStorage.getItem('ghost-user:progress:p')).tracks).toEqual({ basic: { second: { solved: true } } })
    })
})

describe('per-pack progress', () => {
    it('keeps each pack\'s progress and case status separate', () => {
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

        expect(loadProgress('nexus-breach')).toEqual({ tracks: { basic: { 1: { solved: true } } }, caseSolved: true })
        expect(localStorage.getItem('sql_escape_progress_v1')).toBeNull()
        expect(localStorage.getItem('ghost-case-solved')).toBeNull()
        expect(JSON.parse(localStorage.getItem('ghost-user:progress:nexus-breach')).caseSolved).toBe(true)
    })

    it('does not give legacy progress to other packs', () => {
        localStorage.setItem('sql_escape_progress_v1', JSON.stringify({ basic: { 1: { solved: true } } }))
        expect(loadProgress('other-pack')).toEqual({ tracks: {}, caseSolved: false })
        expect(localStorage.getItem('sql_escape_progress_v1')).not.toBeNull()
    })
})
