// Regression guard: every reference solution must still produce its expected answer
// when run through the real engine against the real seed data.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import initSqlJs from 'sql.js'
import { createEngine } from '../engine/sqlEngine.js'
import { basicTasks } from './basic.js'
import { advancedTasks } from './advanced.js'

const seedSql = fs.readFileSync(new URL('../../public/db/ghost-user-db.sql', import.meta.url), 'utf8')

let engine
beforeAll(async () => {
    engine = createEngine({ SQL: await initSqlJs(), seedSql })
})

describe.each([
    ['basic', basicTasks],
    ['advanced', advancedTasks],
])('%s track solutions', (_, tasks) => {
    it.each(tasks.map(t => [t.id, t]))('task %i', (_, task) => {
        const res = engine.exec(task.solution)
        expect(res.length, 'solution returned no rows').toBe(1)
        expect(task.validate(res, task.expectedAnswer)).toBe(true)
    })
})

it('Basic 1: DESCRIBE users reports 8 columns, matching the expected answer', () => {
    const res = engine.exec(basicTasks[0].solution)
    expect(res[0].values).toHaveLength(Number(basicTasks[0].expectedAnswer))
})
