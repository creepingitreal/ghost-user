import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useProgressStore, loadProgress } from './progressStore.js'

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

describe('progressStore.resetFrom', () => {
    let store
    beforeEach(() => {
        store = useProgressStore()
        store.usePack('test-pack')
        for (let id = 1; id <= 5; id++) store.markSolved('basic', id)
        store.markSolved('advanced', 1)
        store.markCaseSolved()
    })

    it('clears the chosen task and every later task in that track only', () => {
        store.resetFrom('basic', 3)
        expect([1, 2, 3, 4, 5].map(id => store.isSolved('basic', id))).toEqual([true, true, false, false, false])
        expect(store.isSolved('advanced', 1)).toBe(true)
        expect(store.isUnlocked('basic', 3)).toBe(true)
        expect(store.isUnlocked('basic', 4)).toBe(false)
    })

    it('re-opens a solved case', () => {
        store.resetFrom('basic', 5)
        expect(store.caseSolved).toBe(false)
    })

    it('resetting from task 1 clears the whole track', () => {
        store.resetFrom('basic', 1)
        expect(store.countSolved('basic')).toBe(0)
    })
})

describe('per-pack progress', () => {
    it('keeps each pack\'s progress and case status separate', () => {
        const store = useProgressStore()
        store.usePack('pack-a')
        store.markSolved('basic', 1)
        store.markCaseSolved()

        store.usePack('pack-b')
        expect(store.isSolved('basic', 1)).toBe(false)
        expect(store.caseSolved).toBe(false)

        store.usePack('pack-a')
        expect(store.isSolved('basic', 1)).toBe(true)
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
