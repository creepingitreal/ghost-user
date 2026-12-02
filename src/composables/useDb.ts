// Browser entry point for the SQL engine.
// sql.js (SQLite compiled to WASM), its .wasm binary and the active pack's
// database are loaded lazily on first use, keeping them out of the initial bundle.
// The engine is rebuilt whenever the active pack changes.

import { usePackStore, fetchPackSql } from '../stores/packStore'
import type { Engine, ResultSet } from '../engine/types'
import type { Pack } from '../packs/types'

let _engine: { pack: Pack | null; promise: Promise<Engine> | null } = { pack: null, promise: null }

/** Build a fresh engine from a database script (also used to check dropped packs). */
export async function buildEngine(seedSql: string, dbName = 'sandbox'): Promise<Engine> {
  const [{ default: initSqlJs }, { default: wasmUrl }, { createEngine }] = await Promise.all([
    import('sql.js'),
    import('sql.js/dist/sql-wasm-browser.wasm?url'),
    import('../engine/sqlEngine'),
  ])
  const SQL = await initSqlJs({ locateFile: () => wasmUrl })
  return createEngine({ SQL, seedSql, dbName })
}

async function loadEngine(pack: Pack): Promise<Engine> {
  return buildEngine(await fetchPackSql(pack), pack.id.replace(/-/g, '_'))
}

// Retries on the next call if loading failed (e.g. a flaky network request)
function getEngine(pack: Pack): Promise<Engine> {
  // Keyed on the pack object: loading a different (or edited) pack rebuilds the database
  if (_engine.pack !== pack || !_engine.promise) {
    const previous = _engine.promise
    previous?.then((e) => e.close()).catch(() => {})
    const promise = loadEngine(pack).catch((err) => {
      console.error('[useDb] engine failed to load:', err)
      if (_engine.promise === promise) _engine = { pack: null, promise: null }
      throw err
    })
    _engine = { pack, promise }
  }
  return _engine.promise!
}

export function useDb() {
  const packStore = usePackStore()
  // Screens using the database only render once a pack is in play
  const pack = () => packStore.pack!
  // Start loading early; errors surface on the first exec()
  getEngine(pack()).catch(() => {})
  return {
    async exec(rawSql: string): Promise<ResultSet[]> {
      const engine = await getEngine(pack())
      return engine.exec(rawSql)
    },
    async isReady() {
      await getEngine(pack())
      return true
    },
  }
}
