import { describe, it, expect } from 'vitest'
import { legacyTasks, activePack } from './activePack.js'

describe('legacyTasks adapter', () => {
    it('maps pack tasks to numbered tasks the current views use', () => {
        const basic = legacyTasks('basic')
        expect(basic.map(t => t.id)).toEqual([1, 2, 3, 4, 5])
        expect(basic[0]).toMatchObject({ slug: 'map-schema', clue: 'GHOST', expectedAnswer: '8' })
        expect(legacyTasks('advanced')).toHaveLength(10)
    })

    it('validate() applies the agreed answer rules and pack feedback', () => {
        const [, , outflow, entry] = legacyTasks('basic')
        expect(outflow.validate(null, '-436,200.00')).toBe(true)
        expect(entry.validate(null, '4 : 3')).toBe(true)
        expect(entry.validate(null, '4:4')).toBe(activePack.tracks[0].tasks[3].feedback)
    })

    it('throws for an unknown track', () => {
        expect(() => legacyTasks('expert')).toThrow(/Unknown track "expert"/)
    })
})
