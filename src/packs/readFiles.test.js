// Folder and file drops, using stand-ins for the browser's FileSystemEntry API.
import { describe, it, expect } from 'vitest'
import { readDataTransfer, readFileList } from './readFiles.js'
import { assemblePack } from './loadPack.js'

const file = (name, text = '', extra = {}) => Object.assign(new File([text], name), extra)

const fileEntry = (name, text) => ({
    isFile: true, isDirectory: false, name,
    file: ok => ok(file(name, text)),
})
const brokenFileEntry = name => ({
    isFile: true, isDirectory: false, name,
    file: (_ok, fail) => fail(new Error('unreadable')),
})
// Browsers hand back a folder's entries in batches; an empty batch means done.
const dirEntry = (name, children, batchSize = 100) => ({
    isFile: false, isDirectory: true, name,
    createReader() {
        let i = 0
        return {
            readEntries(ok) {
                const batch = children.slice(i, i + batchSize)
                i += batchSize
                ok(batch)
            },
        }
    },
})
const dropOf = entries => ({ items: entries.map(e => ({ webkitGetAsEntry: () => e })), files: [] })

const byName = list => [...list].sort((a, b) => a.name.localeCompare(b.name))

describe('readDataTransfer', () => {
    it('walks a dropped folder, keeps paths, and skips other files', async () => {
        const folder = dirEntry('my-case', [
            fileEntry('pack.json', '{"id":"my-case"}'),
            fileEntry('database.sql', 'CREATE TABLE t (x INT);'),
            fileEntry('notes.txt', 'ignore me'),
            dirEntry('extra', [fileEntry('seed.sql', 'SELECT 1;'), fileEntry('cover.png', '')]),
        ])

        const files = await readDataTransfer(dropOf([folder]))

        expect(byName(files)).toEqual([
            { name: 'my-case/database.sql', size: 23, text: 'CREATE TABLE t (x INT);' },
            { name: 'my-case/extra/seed.sql', size: 9, text: 'SELECT 1;' },
            { name: 'my-case/pack.json', size: 16, text: '{"id":"my-case"}' },
        ])
    })

    it('reads every batch of a large folder', async () => {
        const children = Array.from({ length: 7 }, (_, i) => fileEntry(`part-${i}.sql`, `-- ${i}`))
        const files = await readDataTransfer(dropOf([dirEntry('big', children, 3)]))
        expect(files).toHaveLength(7)
    })

    it('reads loose files dropped together', async () => {
        const files = await readDataTransfer(dropOf([fileEntry('pack.json', '{}'), fileEntry('database.sql', '')]))
        expect(files.map(f => f.name).sort()).toEqual(['database.sql', 'pack.json'])
    })

    it('skips files the browser cannot read instead of failing the drop', async () => {
        const files = await readDataTransfer(dropOf([dirEntry('case', [brokenFileEntry('pack.json'), fileEntry('database.sql', '')])]))
        expect(files.map(f => f.name)).toEqual(['case/database.sql'])
    })

    it('falls back to the plain file list when entries are unavailable', async () => {
        const files = await readDataTransfer({ items: [], files: [file('pack.json', '{}'), file('readme.md', '#')] })
        expect(files.map(f => f.name)).toEqual(['pack.json'])
    })

    it('gives assemblePack what it needs from a dropped folder', async () => {
        const pack = { id: 'my-case', database: { file: 'database.sql' } }
        const folder = dirEntry('my-case', [
            fileEntry('pack.json', JSON.stringify(pack)),
            fileEntry('database.sql', 'CREATE TABLE t (x INT);'),
        ])

        const result = assemblePack(await readDataTransfer(dropOf([folder])))

        expect(result.errors).toEqual([])
        expect(result.pack).toEqual(pack)
        expect(result.sql).toBe('CREATE TABLE t (x INT);')
    })
})

describe('readFileList', () => {
    it('keeps .json and .sql files and their folder paths', async () => {
        const files = await readFileList([
            file('pack.json', '{}', { webkitRelativePath: 'my-case/pack.json' }),
            file('database.sql', ''),
            file('photo.jpg', ''),
        ])
        expect(files.map(f => f.name)).toEqual(['my-case/pack.json', 'database.sql'])
    })
})
