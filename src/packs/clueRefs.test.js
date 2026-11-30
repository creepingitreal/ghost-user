import { describe, it, expect } from 'vitest'
import { splitClueRefs, neededClueWords } from './clueRefs.js'

describe('splitClueRefs', () => {
    it('splits text into plain parts and clue references', () => {
        expect(splitClueRefs('The first contact in [ORIGIN]. See [SIEGE]!')).toEqual([
            { text: 'The first contact in ' }, { ref: 'ORIGIN' }, { text: '. See ' }, { ref: 'SIEGE' }, { text: '!' },
        ])
    })

    it('leaves text without references untouched, and ignores lowercase brackets', () => {
        expect(splitClueRefs('A [redacted] report')).toEqual([{ text: 'A [redacted] report' }])
        expect(splitClueRefs('')).toEqual([])
    })
})

describe('neededClueWords', () => {
    it('collects clues referenced in task and finale prompts only', () => {
        const pack = {
            tracks: [{ tasks: [
                { prompt: 'No refs here.', story: 'Story mentions [IGNORED].', hints: ['[ALSO_IGNORED]'] },
                { prompt: 'Using [ALPHA] and [BETA]…' },
            ] }],
            finale: { prompt: 'Combine [BETA] and [GAMMA].' },
        }
        expect(neededClueWords(pack)).toEqual(new Set(['ALPHA', 'BETA', 'GAMMA']))
    })
})
