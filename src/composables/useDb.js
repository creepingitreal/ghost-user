// Browser entry point for the SQL engine.
// sql.js (SQLite compiled to WASM), its .wasm binary and the active pack's
// database are loaded lazily on first use, keeping them out of the initial bundle.
// The engine is rebuilt whenever the active pack changes.

import { usePackStore } from '../stores/packStore.js'

let _engine = { pack: null, promise: null }

async function loadDatabaseSql(pack) {
    if (pack.database.sql) return pack.database.sql
    const res = await fetch(`${import.meta.env.BASE_URL}packs/${pack.id}/${pack.database.file}`)
    if (!res.ok) throw new Error(`Failed to load the pack database (${res.status})`)
    return res.text()
}

async function loadEngine(pack) {
    const [{ default: initSqlJs }, { default: wasmUrl }, { createEngine }, seedSql] = await Promise.all([
        import('sql.js'),
        import('sql.js/dist/sql-wasm-browser.wasm?url'),
        import('../engine/sqlEngine.js'),
        loadDatabaseSql(pack),
    ])
    const SQL = await initSqlJs({ locateFile: () => wasmUrl })
    return createEngine({ SQL, seedSql, dbName: pack.id.replace(/-/g, '_') })
}

// Retries on the next call if loading failed (e.g. a flaky network request)
function getEngine(pack) {
    // Keyed on the pack object: loading a different (or edited) pack rebuilds the database
    if (_engine.pack !== pack || !_engine.promise) {
        const previous = _engine.promise
        previous?.then(e => e.close()).catch(() => {})
        const promise = loadEngine(pack).catch(err => {
            console.error('[useDb] engine failed to load:', err)
            if (_engine.promise === promise) _engine = { pack: null, promise: null }
            throw err
        })
        _engine = { pack, promise }
    }
    return _engine.promise
}

export function useDb() {
    const packStore = usePackStore()
    // Start loading early; errors surface on the first exec()
    getEngine(packStore.pack).catch(() => {})
    return {
        async exec(rawSql) {
            const engine = await getEngine(packStore.pack)
            return engine.exec(rawSql)
        },
        async isReady() { await getEngine(packStore.pack); return true },
    }
}
