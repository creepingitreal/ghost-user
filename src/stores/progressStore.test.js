import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useProgressStore } from './progressStore.js'

describe('progressStore.resetFrom', () => {
    let store
    beforeEach(() => {
        setActivePinia(createPinia())
        store = useProgressStore()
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
