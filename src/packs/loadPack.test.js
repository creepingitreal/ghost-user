import { describe, it, expect, beforeAll } from 'vitest'
import initSqlJs from 'sql.js'
import { createEngine } from '../engine/sqlEngine.js'
import { assemblePack, checkPack, toBundle, MAX_PACK_BYTES } from './loadPack.js'
import minimal from './fixtures/minimal-pack.json'

const SQL_TEXT = minimal.database.sql
const folderPack = () => {
    const { database, ...rest } = structuredClone(minimal)
    return { ...rest, database: { file: 'database.sql' } }
}
const file = (name, data) => ({ name, text: typeof data === 'string' ? data : JSON.stringify(data) })

let engineFor
beforeAll(async () => {
    const SQL = await initSqlJs()
    engineFor = sql => createEngine({ SQL, seedSql: sql })
})

describe('assemblePack', () => {
    it('accepts pack.json + database.sql', () => {
        const res = assemblePack([file('pack.json', folderPack()), file('database.sql', SQL_TEXT)])
        expect(res.errors).toEqual([])
        expect(res.sql).toBe(SQL_TEXT)
        expect(res.pack.id).toBe('test-pack')
    })

    it('accepts a dropped folder (paths) and ignores other files', () => {
        const res = assemblePack([
            file('my-case/pack.json', folderPack()),
            file('my-case/database.sql', SQL_TEXT),
            file('my-case/notes.txt', 'ignored'),
        ])
        expect(res.errors).toEqual([])
    })

    it('accepts a single-file bundle with the SQL inlined', () => {
        const res = assemblePack([file('test-pack.pack.json', minimal)])
        expect(res.errors).toEqual([])
        expect(res.sql).toBe(SQL_TEXT)
    })

    it('explains a missing database file', () => {
        expect(assemblePack([file('pack.json', folderPack())]).errors[0])
            .toMatch(/uses "database.sql", but that file wasn't dropped/)
    })

    it('reports invalid JSON with the file name', () => {
        expect(assemblePack([file('pack.json', '{ "id": ')]).errors[0]).toMatch(/^pack.json: not valid JSON/)
    })

    it('asks for a pack when no JSON is dropped, and rejects ambiguous drops', () => {
        expect(assemblePack([file('database.sql', SQL_TEXT)]).errors[0]).toMatch(/No pack.json found/)
        expect(assemblePack([file('a.json', minimal), file('b.json', minimal)]).errors[0]).toMatch(/Found 2 JSON files/)
    })

    it('enforces the 5 MB limit', () => {
        const big = { name: 'database.sql', size: MAX_PACK_BYTES + 1, text: '' }
        expect(assemblePack([file('pack.json', folderPack()), big]).errors[0]).toMatch(/limit is 5 MB/)
    })
})

describe('toBundle', () => {
    it('inlines the SQL in place of the file reference', () => {
        expect(toBundle(folderPack(), 'SELECT 1').database).toEqual({ sql: 'SELECT 1' })
    })
})

describe('checkPack', () => {
    it('passes a valid pack whose solutions all run', async () => {
        expect(await checkPack(minimal, SQL_TEXT, engineFor)).toEqual([])
    })

    it('returns schema errors first', async () => {
        const pack = structuredClone(minimal)
        delete pack.finale
        expect(await checkPack(pack, SQL_TEXT, engineFor)).toEqual(['pack: missing required field "finale"'])
    })

    it('reports SQL that fails to load', async () => {
        const errors = await checkPack(minimal, 'CREATE TABLE oops (', engineFor)
        expect(errors[0]).toMatch(/^database: the SQL failed to load/)
    })

    it('reports solutions that fail or return nothing', async () => {
        const pack = structuredClone(minimal)
        pack.tracks[0].tasks[0].solution = 'SELECT nope FROM users;'
        pack.finale.solution = "SELECT name FROM users WHERE id = 99;"
        expect(await checkPack(pack, SQL_TEXT, engineFor)).toEqual([
            "tracks › basic › count-users › solution: Unknown column 'nope' in 'field list'",
            'finale › solution: returns no rows',
        ])
    })

    it("reports a solution whose result doesn't show what the check expects", async () => {
        const pack = structuredClone(minimal)
        pack.finale.check = { answer: 'ann:1' }
        expect(await checkPack(pack, SQL_TEXT, engineFor)).toEqual([
            'finale › check: the solution\'s result doesn\'t show "ann:1". ' +
            'If the answer is worked out from the result, list the values it shows in "resultContains", or set it to false.',
        ])
    })

    it('accepts resultContains values the solution shows, or the check turned off', async () => {
        const listed = structuredClone(minimal)
        listed.finale.check = { answer: 'ann:1', resultContains: ['ann'] }
        expect(await checkPack(listed, SQL_TEXT, engineFor)).toEqual([])
        const off = structuredClone(minimal)
        off.finale.check = { answer: 'ann:1', resultContains: false }
        expect(await checkPack(off, SQL_TEXT, engineFor)).toEqual([])
    })
})
