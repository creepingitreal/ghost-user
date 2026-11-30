// Browser entry point for the SQL engine.
// sql.js (SQLite compiled to WASM), its .wasm binary and the seed script are all
// loaded lazily on first use, keeping them out of the initial bundle.

const SEED_URL = `${import.meta.env.BASE_URL}db/ghost-user-db.sql`

let _enginePromise = null

async function loadEngine() {
    const [{ default: initSqlJs }, { default: wasmUrl }, { createEngine }, seedSql] = await Promise.all([
        import('sql.js'),
        import('sql.js/dist/sql-wasm-browser.wasm?url'),
        import('../engine/sqlEngine.js'),
        fetch(SEED_URL).then(r => {
            if (!r.ok) throw new Error(`Failed to load database seed (${r.status})`)
            return r.text()
        }),
    ])
    const SQL = await initSqlJs({ locateFile: () => wasmUrl })
    return createEngine({ SQL, seedSql, dbName: 'ghost_user' })
}

// Retries on the next call if loading failed (e.g. a flaky network request)
function getEngine() {
    if (!_enginePromise) {
        _enginePromise = loadEngine().catch(err => {
            console.error('[useDb] engine failed to load:', err)
            _enginePromise = null
            throw err
        })
    }
    return _enginePromise
}

export function useDb() {
    // Start loading early; errors surface on the first exec()
    getEngine().catch(() => {})
    return {
        async exec(rawSql) {
            const engine = await getEngine()
            return engine.exec(rawSql)
        },
        async isReady() { await getEngine(); return true },
    }
}
