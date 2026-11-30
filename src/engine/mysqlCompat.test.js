import { describe, it, expect } from 'vitest'
import {
    splitStatements,
    translateStatement,
    caseInsensitiveSchema,
    dateFormat,
    parseDateTime,
    toMysqlError,
    READ_ONLY_MESSAGE,
} from './mysqlCompat.js'

describe('splitStatements', () => {
    it('splits on semicolons and drops empty statements', () => {
        expect(splitStatements('SHOW TABLES; DESCRIBE users;;  ')).toEqual(['SHOW TABLES', 'DESCRIBE users'])
    })

    it('ignores semicolons inside quotes', () => {
        expect(splitStatements(`SELECT 'a;b', "c;d", \`e;f\`; SELECT 1`))
            .toEqual([`SELECT 'a;b', "c;d", \`e;f\``, 'SELECT 1'])
    })

    it('handles doubled and backslash-escaped quotes', () => {
        expect(splitStatements(`SELECT 'it''s; fine'; SELECT 'a\\'b;c'`))
            .toEqual([`SELECT 'it''s; fine'`, `SELECT 'a\\'b;c'`])
    })

    it('strips --, # and /* */ comments, including ones containing ; or quotes', () => {
        const sql = `-- don't split; here\nSELECT 1 /* a; 'b */ + 1; # it's a comment;\nSELECT 2`
        expect(splitStatements(sql)).toEqual(['SELECT 1   + 1', 'SELECT 2'])
    })
})

describe('translateStatement', () => {
    it('maps SHOW TABLES to sqlite_master', () => {
        const t = translateStatement('show tables', { dbName: 'demo' })
        expect(t.type).toBe('sql')
        expect(t.sql).toMatch(/sqlite_master/)
        expect(t.sql).toMatch(/Tables_in_demo/)
    })

    it.each([
        'DESCRIBE users', 'desc users', 'EXPLAIN users', 'DESCRIBE `users`',
        'SHOW COLUMNS FROM users', 'SHOW FULL COLUMNS IN users', 'SHOW FIELDS FROM users',
    ])('maps %s to describe', sql => {
        expect(translateStatement(sql)).toEqual({ type: 'describe', table: 'users' })
    })

    it('maps SHOW CREATE TABLE', () => {
        expect(translateStatement('SHOW CREATE TABLE users')).toEqual({ type: 'showCreate', table: 'users' })
    })

    it('leaves EXPLAIN SELECT and normal queries alone', () => {
        expect(translateStatement('SELECT * FROM users ORDER BY id DESC').type).toBe('sql')
        expect(translateStatement('EXPLAIN SELECT 1').type).toBe('sql')
    })

    it.each([
        ['SHOW DATABASES', /only one database/],
        ['USE ghost', /already connected/],
        ['CALL do_thing()', /procedures/],
        ['SET @x = 1', /administration/],
        ['PRAGMA query_only = OFF', /isn’t part of MySQL/],
        ['ATTACH ":memory:" AS m', /isn’t part of MySQL/],
        ['SHOW PROCESSLIST', /SHOW TABLES/],
    ])('rejects unsupported command %s with a friendly message', (sql, msg) => {
        const t = translateStatement(sql)
        expect(t.type).toBe('error')
        expect(t.message).toMatch(msg)
    })

    it.each(['DROP TABLE users', 'delete from users', 'UPDATE users SET id = 1', 'INSERT INTO users VALUES (1)',
        'CREATE TABLE x (a INT)', 'TRUNCATE users', 'ALTER TABLE users ADD c INT'])(
        'rejects write statement %s as read-only', sql => {
            expect(translateStatement(sql)).toEqual({ type: 'error', message: READ_ONLY_MESSAGE })
        })
})

describe('caseInsensitiveSchema', () => {
    it('adds COLLATE NOCASE to text columns only', () => {
        const out = caseInsensitiveSchema('CREATE TABLE t (id INTEGER, name TEXT, code VARCHAR(10), n REAL);')
        expect(out).toContain('name TEXT COLLATE NOCASE')
        expect(out).toContain('code VARCHAR(10) COLLATE NOCASE')
        expect(out).not.toMatch(/INTEGER COLLATE|REAL COLLATE/)
    })

    it('keeps explicit collations, string literals and non-CREATE statements unchanged', () => {
        const out = caseInsensitiveSchema(
            `CREATE TABLE t (a TEXT COLLATE BINARY, b TEXT DEFAULT 'TEXT'); INSERT INTO t VALUES ('TEXT', 'x');`)
        expect(out).toContain('a TEXT COLLATE BINARY')
        expect(out).not.toContain('BINARY COLLATE')
        expect(out).toContain(`b TEXT COLLATE NOCASE DEFAULT 'TEXT'`)
        expect(out).toContain(`INSERT INTO t VALUES ('TEXT', 'x')`)
    })
})

describe('date helpers', () => {
    it('parses MySQL datetime strings and rejects garbage', () => {
        expect(parseDateTime('2024-06-03 02:14:22')).toEqual({ y: 2024, mo: 6, d: 3, h: 2, mi: 14, s: 22 })
        expect(parseDateTime('2024-06-03')).toEqual({ y: 2024, mo: 6, d: 3, h: 0, mi: 0, s: 0 })
        expect(parseDateTime('not a date')).toBeNull()
        expect(parseDateTime(null)).toBeNull()
    })

    it('formats with MySQL DATE_FORMAT specifiers', () => {
        expect(dateFormat('2024-06-03 14:05:09', '%Y-%m-%d %H:%i:%s')).toBe('2024-06-03 14:05:09')
        expect(dateFormat('2024-06-03 14:05:09', '%W %e %M %y, %h:%i %p')).toBe('Monday 3 June 24, 02:05 PM')
        expect(dateFormat('2024-06-03', '%a %b %j %%')).toBe('Mon Jun 155 %')
        expect(dateFormat('nope', '%Y')).toBeNull()
    })
})

describe('toMysqlError', () => {
    it.each([
        ['no such column: usernme', `Unknown column 'usernme' in 'field list'`],
        ['no such table: userz', `Table 'db.userz' doesn't exist`],
        ['near "FORM": syntax error', `You have an error in your SQL syntax near 'FORM'`],
        ['attempt to write a readonly database', READ_ONLY_MESSAGE],
        ['something else', 'something else'],
    ])('%s', (input, expected) => {
        expect(toMysqlError(input, { dbName: 'db' })).toBe(expected)
    })
})
