// Folder and file drops, using stand-ins for the browser's FileSystemEntry API.
import { describe, it, expect } from 'vitest'
import { readDataTransfer, readFileList } from './readFiles'
import { assemblePack } from './loadPack'

const file = (name: string, text = '', extra: Record<string, unknown> = {}) =>
  Object.assign(new File([text], name), extra)

type Entry = Pick<FileSystemEntry, 'isFile' | 'isDirectory' | 'name'>

const fileEntry = (name: string, text: string) => ({
  isFile: true,
  isDirectory: false,
  name,
  file: (ok: (f: File) => void) => ok(file(name, text)),
})
const brokenFileEntry = (name: string) => ({
  isFile: true,
  isDirectory: false,
  name,
  file: (_ok: unknown, fail: (e: Error) => void) => fail(new Error('unreadable')),
})
// Browsers hand back a folder's entries in batches; an empty batch means done.
const dirEntry = (name: string, children: Entry[], batchSize = 100) => ({
  isFile: false,
  isDirectory: true,
  name,
  createReader() {
    let i = 0
    return {
      readEntries(ok: (batch: Entry[]) => void) {
        const batch = children.slice(i, i + batchSize)
        i += batchSize
        ok(batch)
      },
    }
  },
})
// Only the parts of DataTransfer that readDataTransfer uses
const asDrop = (stub: { items: unknown[]; files: File[] }) => stub as unknown as DataTransfer
const dropOf = (entries: Entry[]) => asDrop({ items: entries.map((e) => ({ webkitGetAsEntry: () => e })), files: [] })

const byName = (list: { name: string }[]) => [...list].sort((a, b) => a.name.localeCompare(b.name))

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
    expect(files.map((f) => f.name).sort()).toEqual(['database.sql', 'pack.json'])
  })

  it('skips files the browser cannot read instead of failing the drop', async () => {
    const files = await readDataTransfer(
      dropOf([dirEntry('case', [brokenFileEntry('pack.json'), fileEntry('database.sql', '')])]),
    )
    expect(files.map((f) => f.name)).toEqual(['case/database.sql'])
  })

  it('falls back to the plain file list when entries are unavailable', async () => {
    const files = await readDataTransfer(
      asDrop({ items: [], files: [file('pack.json', '{}'), file('readme.md', '#')] }),
    )
    expect(files.map((f) => f.name)).toEqual(['pack.json'])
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
    expect(files.map((f) => f.name)).toEqual(['my-case/pack.json', 'database.sql'])
  })
})
