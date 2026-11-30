import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { buildTracks } from './packModel.js'
import minimal from './fixtures/minimal-pack.json'

const nexus = JSON.parse(fs.readFileSync(new URL('../../public/packs/nexus-breach/pack.json', import.meta.url), 'utf8'))

describe('buildTracks', () => {
    it('numbers tasks by position and keeps their slugs', () => {
        const [basic, advanced] = buildTracks(nexus)
        expect(basic.tasks.map(t => t.id)).toEqual([1, 2, 3, 4, 5])
        expect(basic.tasks[0]).toMatchObject({ slug: 'map-schema', clue: 'GHOST' })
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
