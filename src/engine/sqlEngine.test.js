import { describe, it, expect, beforeAll } from 'vitest'
import initSqlJs from 'sql.js'
import { createEngine } from './sqlEngine.js'
import { READ_ONLY_MESSAGE } from './mysqlCompat.js'

const SEED = `
    -- tiny fixture; comments with ; and ' must not break loading
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT NOT NULL, role VARCHAR(20), created_at TEXT);
    INSERT INTO users VALUES (1, 'alice', 'Admin', '2024-06-03 02:14:22'), (2, 'bob', 'analyst', '2024-05-30 09:00:00');
    CREATE TABLE logins (id INTEGER, user_id INTEGER, ok INTEGER);
    INSERT INTO logins VALUES (1, 1, 1), (2, 1, 0), (3, 2, 1);
`

let SQL
let engine
beforeAll(async () => {
    SQL = await initSqlJs()
    engine = createEngine({ SQL, seedSql: SEED, dbName: 'demo' })
})

const rows = r => r[0]?.values ?? []

describe('MySQL commands', () => {
    it('SHOW TABLES lists real tables with a MySQL-style header', () => {
        const [res] = engine.exec('SHOW TABLES;')
        expect(res.columns).toEqual(['Tables_in_demo'])
        expect(res.values.flat()).toEqual(['logins', 'users'])
    })

    it('DESCRIBE reads columns from the database', () => {
        const [res] = engine.exec('DESCRIBE users')
        expect(res.columns).toEqual(['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'])
        expect(res.values).toEqual([
            ['id', 'INTEGER', 'YES', 'PRI', null, ''],
            ['username', 'TEXT', 'NO', '', null, ''],
            ['role', 'VARCHAR(20)', 'YES', '', null, ''],
            ['created_at', 'TEXT', 'YES', '', null, ''],
        ])
    })

    it('DESCRIBE is case-insensitive on the table name and errors on unknown tables', () => {
        expect(rows(engine.exec('desc USERS'))).toHaveLength(4)
        expect(() => engine.exec('DESCRIBE nope')).toThrow(`Table 'demo.nope' doesn't exist`)
    })

    it('SHOW CREATE TABLE returns the DDL', () => {
        const [res] = engine.exec('SHOW CREATE TABLE logins')
        expect(res.columns).toEqual(['Table', 'Create Table'])
        expect(res.values[0][1]).toMatch(/^CREATE TABLE logins/)
    })

    it('returns every statement result, in order, for multi-statement input', () => {
        const res = engine.exec('SHOW TABLES; DESCRIBE users;')
        expect(res.map(r => r.values.length)).toEqual([2, 4])
        expect(res.map(r => r.sql)).toEqual(['SHOW TABLES', 'DESCRIBE users'])
        expect(res[1].columns[0]).toBe('Field')
    })

    it('keeps column names when a query matches no rows', () => {
        const [res] = engine.exec(`SELECT id, username FROM users WHERE role = 'nobody'`)
        expect(res.columns).toEqual(['id', 'username'])
        expect(res.values).toEqual([])
    })
})

describe('MySQL semantics', () => {
    it('compares text case-insensitively like MySQL', () => {
        expect(rows(engine.exec(`SELECT id FROM users WHERE role = 'admin'`))).toEqual([[1]])
        expect(rows(engine.exec(`SELECT id FROM users WHERE username = 'ALICE'`))).toEqual([[1]])
    })

    it('accepts backticks, double-quoted strings and LIMIT offset, count', () => {
        expect(rows(engine.exec('SELECT `username` FROM `users` WHERE role = "analyst"'))).toEqual([['bob']])
        expect(rows(engine.exec('SELECT id FROM users ORDER BY id LIMIT 1, 1'))).toEqual([[2]])
    })

    it('provides MySQL functions', () => {
        const [res] = engine.exec(`
            SELECT CONCAT(username, '@', role), CONCAT('a', NULL), YEAR(created_at), MONTH(created_at),
                   DATE_FORMAT(created_at, '%d/%m/%Y'), DATEDIFF('2024-06-03', '2024-05-30'),
                   IF(id = 1, 'yes', 'no'), IFNULL(NULL, 'x')
            FROM users WHERE id = 1`)
        expect(res.values[0]).toEqual(['alice@Admin', null, 2024, 6, '03/06/2024', 4, 'yes', 'x'])
    })

    it('NOW() and CURDATE() return MySQL-formatted values', () => {
        const [[now, today]] = rows(engine.exec('SELECT NOW(), CURDATE()'))
        expect(now).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
        expect(today).toBe(now.slice(0, 10))
    })
})

describe('read-only sandbox', () => {
    it.each(['DROP TABLE users', 'DELETE FROM users', 'UPDATE users SET role = NULL',
        'CREATE TABLE x (a INT)', 'INSERT INTO users VALUES (3, "x", "y", "z")'])(
        'blocks %s and keeps the data intact', sql => {
            expect(() => engine.exec(sql)).toThrow(READ_ONLY_MESSAGE)
            expect(rows(engine.exec('SELECT COUNT(*) FROM users'))).toEqual([[2]])
        })

    it('blocks writes hidden behind a CTE at the engine level', () => {
        expect(() => engine.exec('WITH x AS (SELECT 1) DELETE FROM users')).toThrow(READ_ONLY_MESSAGE)
        expect(rows(engine.exec('SELECT COUNT(*) FROM users'))).toEqual([[2]])
    })

    it('blocks attempts to switch read-only mode off', () => {
        expect(() => engine.exec('PRAGMA query_only = OFF')).toThrow(/supported in this sandbox/)
        expect(() => engine.exec('DROP TABLE users')).toThrow(READ_ONLY_MESSAGE)
    })
})

describe('errors', () => {
    it('rewords SQLite errors in MySQL style and shows where it failed', () => {
        expect(() => engine.exec('SELECT usernme FROM users')).toThrow(/Unknown column 'usernme'.*\n→ near: SELECT usernme/s)
        expect(() => engine.exec('SELECT * FROM userz')).toThrow(`Table 'demo.userz' doesn't exist`)
        expect(() => engine.exec('SELECT * FORM users')).toThrow(/error in your SQL syntax near 'FORM'/)
    })
})
