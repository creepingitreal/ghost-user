// Assembles a content pack from user-supplied files and checks it end to end:
// schema + rules, then loads its database and runs every reference solution.
// Accepts: pack.json + database.sql (or a folder containing them), or a single
// bundle .json with the SQL inlined as database.sql.

import type { Engine } from '../engine/types'
import type { Checkable, Pack } from './types'

export const MAX_PACK_BYTES = 5 * 1024 * 1024

/** A dropped or chosen file; `name` may include a folder path. */
export interface PackFile {
  name: string
  size?: number
  text: string
}

export interface AssembledPack {
  /** Parsed but not yet validated, so its shape is unknown. */
  pack: unknown
  sql?: string | null
  errors: string[]
}

const fileName = (f: PackFile) => f.name.split('/').pop() ?? f.name

export function assemblePack(files: PackFile[]): AssembledPack {
  const relevant = files.filter((f) => /\.(json|sql)$/i.test(fileName(f)))
  const total = relevant.reduce((n, f) => n + (f.size ?? f.text.length), 0)
  if (total > MAX_PACK_BYTES) {
    return { pack: null, errors: [`The pack is ${(total / 1024 / 1024).toFixed(1)} MB — the limit is 5 MB.`] }
  }

  const jsons = relevant.filter((f) => /\.json$/i.test(fileName(f)))
  const sqls = relevant.filter((f) => /\.sql$/i.test(fileName(f)))
  if (jsons.length === 0) {
    return {
      pack: null,
      errors: ['No pack.json found. Drop a pack.json with its database.sql, the pack folder, or a single-file bundle.'],
    }
  }

  // Prefer a file literally called pack.json (a folder may contain other JSON)
  const packFile =
    jsons.find((f) => fileName(f).toLowerCase() === 'pack.json') ?? (jsons.length === 1 ? jsons[0] : null)
  if (!packFile) {
    return {
      pack: null,
      errors: [`Found ${jsons.length} JSON files (${jsons.map(fileName).join(', ')}). Drop one pack at a time.`],
    }
  }

  let pack: { database?: { file?: unknown; sql?: unknown } } | null
  try {
    pack = JSON.parse(packFile.text)
  } catch (e) {
    return { pack: null, errors: [`${fileName(packFile)}: not valid JSON — ${(e as Error).message}`] }
  }

  const db = pack?.database
  if (db && typeof db === 'object' && typeof db.file === 'string' && db.sql === undefined) {
    const sqlFile = sqls.find((f) => fileName(f) === db.file)
    if (!sqlFile) {
      return {
        pack: null,
        errors: [
          `database: pack.json uses "${db.file}", but that file wasn't dropped. Drop it together with pack.json, or drop the whole folder.`,
        ],
      }
    }
    return { pack, sql: sqlFile.text, errors: [] }
  }
  return { pack, sql: typeof db?.sql === 'string' ? db.sql : null, errors: [] }
}

/** Return a copy of the pack with its SQL inlined (the single-file bundle form). */
export function toBundle(pack: Pack, sql: string): Pack {
  const { database, ...rest } = pack
  return { ...rest, database: { sql } }
}

/**
 * Full check: schema/rules, then the database loads, every solution runs and its result shows what the check expects.
 * Returns the problems found (empty when the pack is good).
 * @param pack  parsed pack (database may be file or sql)
 * @param sql   the database script
 */
export async function checkPack(
  pack: unknown,
  sql: string,
  createEngine: (sql: string) => Engine | Promise<Engine>,
): Promise<string[]> {
  const { validatePack } = await import('./validatePack')
  const { resultShowsAnswer, expectedInResult } = await import('./answers')
  const { errors } = validatePack(pack)
  if (errors.length) return errors
  const valid = pack as Pack

  let engine: Engine
  try {
    engine = await createEngine(sql)
  } catch (e) {
    return [`database: the SQL failed to load — ${(e as Error).message}`]
  }

  const problems: string[] = []
  const tasks: [string, Checkable][] = [
    ...valid.tracks.flatMap((t) => t.tasks.map((task): [string, Checkable] => [`tracks › ${t.id} › ${task.id}`, task])),
    ['finale', valid.finale],
  ]
  for (const [where, task] of tasks) {
    try {
      const res = engine.exec(task.solution)
      if (!res.some((r) => r.values.length)) problems.push(`${where} › solution: returns no rows`)
      else if (!resultShowsAnswer(res, task.check)) {
        // resultShowsAnswer only fails when there's something to show
        const wanted = expectedInResult(task.check)!
          .map((g) => g.map((v) => JSON.stringify(v)).join(' or '))
          .join(', ')
        problems.push(
          `${where} › check: the solution's result doesn't show ${wanted}. ` +
            'If the answer is worked out from the result, list the values it shows in "resultContains", or set it to false.',
        )
      }
    } catch (e) {
      problems.push(`${where} › solution: ${(e as Error).message.split('\n')[0]}`)
    }
  }
  engine.close()
  return problems
}
