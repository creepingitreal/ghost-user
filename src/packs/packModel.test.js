import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { buildTracks, isTaskUnlocked, resumeTask } from './packModel.js'
import minimal from './fixtures/minimal-pack.json'

const nexus = JSON.parse(fs.readFileSync(new URL('../../public/packs/nexus-breach/pack.json', import.meta.url), 'utf8'))

describe('buildTracks', () => {
    it('identifies tasks by slug and numbers them for display', () => {
        const [basic, advanced] = buildTracks(nexus)
        expect(basic.tasks.map(t => t.number)).toEqual([1, 2, 3, 4, 5])
        expect(basic.tasks[0]).toMatchObject({ id: 'count-user-columns', clue: 'GHOST' })
        expect(advanced.tasks).toHaveLength(10)
    })

    it('derives a short source prefix, alternating variant and needed flags', () => {
        const [basic, advanced] = buildTracks(nexus)
        expect([basic.prefix, advanced.prefix]).toEqual(['BAS', 'ADV'])
        expect([basic.variant, advanced.variant]).toEqual(['primary', 'secondary'])
        expect(basic.tasks.find(t => t.clue === 'TERMINUS').needed).toBe(true)
        expect(basic.tasks.find(t => t.clue === 'GHOST').needed).toBe(false)
    })

    it('works for any track ids', () => {
        const pack = structuredClone(minimal)
        pack.tracks[0].id = 'orders'
        pack.tracks[0].level = 'Warm-up'
        const [track] = buildTracks(pack)
        expect(track).toMatchObject({ id: 'orders', prefix: 'WAR', position: 0 })
    })

    it('validate() applies the agreed answer rules and pack feedback', () => {
        const [basic] = buildTracks(nexus)
        expect(basic.tasks[2].validate('-436,200.00')).toBe(true)
        expect(basic.tasks[3].validate('4 : 3')).toBe(true)
        expect(basic.tasks[3].validate('4:4')).toBe(nexus.tracks[0].tasks[3].feedback)
    })
})

describe('unlocking', () => {
    const [basic] = buildTracks(nexus)
    const solved = new Set(['count-user-columns', 'count-shell-accounts'])
    const isSolved = (_track, id) => solved.has(id)

    it('opens a task once every earlier task is solved', () => {
        expect(isTaskUnlocked(basic, 'count-user-columns', isSolved)).toBe(true)
        expect(isTaskUnlocked(basic, 'total-data-exported', isSolved)).toBe(true)
        expect(isTaskUnlocked(basic, 'find-brute-forced-account', isSolved)).toBe(false)
        expect(isTaskUnlocked(basic, 'no-such-task', isSolved)).toBe(false)
    })

    it('resumes at the first unsolved task', () => {
        expect(resumeTask(basic, isSolved).id).toBe('total-data-exported')
        expect(resumeTask(basic, () => true).id).toBe('count-user-columns')
    })
})
