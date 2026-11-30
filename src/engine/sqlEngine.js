// SQL engine: an in-memory SQLite database (sql.js) that speaks MySQL via the
// compatibility layer. Environment-agnostic — the caller passes an initialised
// sql.js module, so the browser (lazy WASM) and Node tests share this code.

import {
    splitStatements,
    translateStatement,
    registerMysqlFunctions,
    caseInsensitiveSchema,
    toMysqlError,
    DESCRIBE_SQL,
} from './mysqlCompat.js'

export class SqlError extends Error {}

/**
 * @param {object} opts
 * @param {object} opts.SQL      initialised sql.js module (result of initSqlJs())
 * @param {string} opts.seedSql  schema + data script, written in SQLite-compatible SQL
 * @param {string} [opts.dbName] name shown in MySQL-style output (e.g. Tables_in_<dbName>)
 */
export function createEngine({ SQL, seedSql, dbName = 'sandbox' }) {
    const db = new SQL.Database()
    db.exec(caseInsensitiveSchema(seedSql))
    registerMysqlFunctions(db)
    // Defence in depth: writes are already rejected in translateStatement
    db.exec('PRAGMA query_only = ON')

    function findTable(name) {
        const r = db.exec(
            `SELECT name FROM sqlite_master
             WHERE type IN ('table', 'view') AND name = ? COLLATE NOCASE`,
            [name],
        )
        return r[0]?.values[0]?.[0] ?? null
    }

    function requireTable(name) {
        const real = findTable(name)
        if (!real) throw new SqlError(`Table '${dbName}.${name}' doesn't exist`)
        return real
    }

    // Run one statement, keeping its column names even when no rows come back
    // (db.exec drops empty results entirely)
    function query(sql, params) {
        const stmt = db.prepare(sql, params)
        try {
            const columns = stmt.getColumnNames()
            const values = []
            while (stmt.step()) values.push(stmt.get())
            return { columns, values }
        } finally {
            stmt.free()
        }
    }

    function runOne(stmt) {
        const t = translateStatement(stmt, { dbName })
        switch (t.type) {
            case 'error':
                throw new SqlError(t.message)
            case 'describe':
                return query(DESCRIBE_SQL, [requireTable(t.table)])
            case 'showCreate':
                return query(
                    `SELECT name AS "Table", sql AS "Create Table" FROM sqlite_master WHERE name = ?`,
                    [requireTable(t.table)],
                )
            default:
                return query(t.sql)
        }
    }

    return {
        /**
         * Run one or more `;`-separated statements.
         * Returns one result set per statement, in order: [{ columns, values, sql }].
         * A query that matches nothing still has its columns, with values: [].
         */
        exec(rawSql) {
            const results = []
            for (const stmt of splitStatements(rawSql)) {
                try {
                    const r = runOne(stmt)
                    if (r.columns.length) results.push({ ...r, sql: stmt })
                } catch (e) {
                    if (e instanceof SqlError) throw e
                    throw new SqlError(`${toMysqlError(e.message, { dbName })}\n→ near: ${stmt.slice(0, 120)}`)
                }
            }
            return results
        },
        close() { db.close() },
    }
}
