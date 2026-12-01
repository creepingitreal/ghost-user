// Every pack shipped in public/packs/ must validate, load, and have working
// reference solutions — including the finale.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import initSqlJs, { type SqlJsStatic } from 'sql.js'
import { createEngine } from '../engine/sqlEngine.js'
import { validatePack } from './validatePack'
import { checkAnswer, resultShowsAnswer } from './answers'
import { neededClueWords } from './clueRefs'
import type { Engine } from '../engine/types'
import type { Checkable, Pack } from './types'

const PACKS_DIR = path.resolve(import.meta.dirname, '../../public/packs')
const packDirs = fs
  .readdirSync(PACKS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(PACKS_DIR, d.name, 'pack.json')))
  .map((d) => d.name)

const readPack = (file: string): Pack => JSON.parse(fs.readFileSync(file, 'utf8'))

let SQL: SqlJsStatic
beforeAll(async () => {
  SQL = await initSqlJs()
})

it('finds at least one pack', () => {
  expect(packDirs.length).toBeGreaterThan(0)
})

describe.each(packDirs)('pack %s', (dir) => {
  const pack = readPack(path.join(PACKS_DIR, dir, 'pack.json'))
  const seedSql = pack.database.file
    ? fs.readFileSync(path.join(PACKS_DIR, dir, pack.database.file), 'utf8')
    : pack.database.sql!
  const tasks: Checkable[] = [...pack.tracks.flatMap((t) => t.tasks), pack.finale]
  let engine: Engine

  beforeAll(() => {
    engine = createEngine({ SQL, seedSql })
  })

  it('is valid', () => {
    expect(validatePack(pack).errors).toEqual([])
  })

  it('lives in a folder named after its id', () => {
    expect(pack.id).toBe(dir)
  })

  it.each(tasks.map((t) => [t.id, t]))('solution for %s runs and returns rows', (_, task) => {
    const res = engine.exec(task.solution)
    expect(
      res.some((r) => r.values.length > 0),
      'solution returned no rows',
    ).toBe(true)
  })

  it.each(tasks.map((t) => [t.id, t]))('expected answer for %s passes its own check', (_, task) => {
    expect(checkAnswer(task.check.answer, task.check)).toBe(true)
  })

  it.each(tasks.map((t) => [t.id, t]))('solution result for %s shows what its check expects', (_, task) => {
    expect(resultShowsAnswer(engine.exec(task.solution), task.check)).toBe(true)
  })
})

describe('nexus-breach', () => {
  const pack = readPack(path.join(PACKS_DIR, 'nexus-breach/pack.json'))
  const seedSql = fs.readFileSync(path.join(PACKS_DIR, 'nexus-breach/database.sql'), 'utf8')
  let engine: Engine
  beforeAll(() => {
    engine = createEngine({ SQL, seedSql })
  })

  it('keeps every answer from before the move into a pack', () => {
    const answers = Object.fromEntries(
      [...pack.tracks.flatMap((t) => t.tasks), pack.finale].map((t) => [t.id, t.check.answer]),
    )
    expect(answers).toEqual({
      'count-user-columns': 8,
      'count-shell-accounts': 3,
      'total-data-exported': -436200,
      'find-brute-forced-account': '4:3',
      'find-external-ip': '185.220.101.34',
      'count-hostile-accounts': 4,
      'count-scripted-sessions': 4,
      'find-first-port': 443,
      'find-largest-extraction': 11,
      'find-puppet-username': 'ghost_proc_44',
      'count-privilege-escalations': 3,
      'count-erased-entries': 44,
      'find-final-action': 'DATA_EXFIL',
      'total-bytes-exfiltrated': 436200000,
      'largest-account-total': 210,
      'find-the-insider': 'liam.cross',
    })
  })

  it('Basic 1: DESCRIBE users reports 8 columns', () => {
    expect(engine.exec('DESCRIBE users')[0].values).toHaveLength(8)
  })

  it('finale solution finds only the insider; the red herring needs the time filter to drop out', () => {
    const users = engine.exec(pack.finale.solution)[0].values.map((r) => r[0])
    expect(new Set(users)).toEqual(new Set(['liam.cross']))
    const unfiltered = engine
      .exec(
        `SELECT DISTINCT u.username FROM audit_logs al JOIN users u ON al.user_id = u.id
                                        WHERE al.action = 'CONFIG_CHANGE' AND al.ip_address LIKE '10.%'`,
      )[0]
      .values.flat()
    expect(unfiltered.sort()).toEqual(['bob.hayes', 'liam.cross'])
  })

  it('Advanced 10 accepts megabytes only, not the raw kilobyte total', () => {
    const task = pack.tracks[1].tasks.find((t) => t.id === 'largest-account-total')!
    expect(checkAnswer('210', task.check)).toBe(true)
    expect(checkAnswer('210000', task.check)).toBe(false)
  })

  it('flags exactly the clues later questions depend on as needed', () => {
    expect(neededClueWords(pack)).toEqual(
      new Set(['TERMINUS', 'PERIMETER', 'CROWN', 'ORIGIN', 'REMOTE', 'OUTFLOW', 'SIEGE']),
    )
  })

  it('Advanced 5 no longer tells players to remember the username', () => {
    const task = pack.tracks[1].tasks.find((t) => t.id === 'find-puppet-username')!
    expect(task.story).not.toMatch(/Final Debrief|note this username/i)
  })
})

describe('starter templates (public/templates)', () => {
  const dir = path.resolve(import.meta.dirname, '../../public/templates')
  const pack = readPack(path.join(dir, 'pack.json'))
  const sql = fs.readFileSync(path.join(dir, pack.database.file!), 'utf8')

  it('pass every check a dropped pack goes through, unedited', async () => {
    const { checkPack } = await import('./loadPack')
    expect(await checkPack(pack, sql, (seed) => createEngine({ SQL, seedSql: seed }))).toEqual([])
  })

  it('point editors at the hosted schema for autocomplete', () => {
    const schema = JSON.parse(fs.readFileSync(path.join(PACKS_DIR, 'pack.schema.json'), 'utf8'))
    expect(pack.$schema).toBe(schema.$id)
  })

  it("don't clash with a built-in pack id", () => {
    expect(packDirs).not.toContain(pack.id)
  })
})
