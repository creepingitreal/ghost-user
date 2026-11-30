// Assembles a content pack from user-supplied files and checks it end to end:
// schema + rules, then loads its database and runs every reference solution.
// Accepts: pack.json + database.sql (or a folder containing them), or a single
// bundle .json with the SQL inlined as database.sql.

export const MAX_PACK_BYTES = 5 * 1024 * 1024

const fileName = f => f.name.split('/').pop()

/**
 * @param {Array<{ name: string, size?: number, text: string }>} files
 * @returns {{ pack: object|null, sql?: string|null, errors: string[] }}
 */
export function assemblePack(files) {
    const relevant = files.filter(f => /\.(json|sql)$/i.test(fileName(f)))
    const total = relevant.reduce((n, f) => n + (f.size ?? f.text.length), 0)
    if (total > MAX_PACK_BYTES) {
        return { pack: null, errors: [`The pack is ${(total / 1024 / 1024).toFixed(1)} MB — the limit is 5 MB.`] }
    }

    const jsons = relevant.filter(f => /\.json$/i.test(fileName(f)))
    const sqls = relevant.filter(f => /\.sql$/i.test(fileName(f)))
    if (jsons.length === 0) {
        return { pack: null, errors: ['No pack.json found. Drop a pack.json with its database.sql, the pack folder, or a single-file bundle.'] }
    }

    // Prefer a file literally called pack.json (a folder may contain other JSON)
    const packFile = jsons.find(f => fileName(f).toLowerCase() === 'pack.json') ?? (jsons.length === 1 ? jsons[0] : null)
    if (!packFile) {
        return { pack: null, errors: [`Found ${jsons.length} JSON files (${jsons.map(fileName).join(', ')}). Drop one pack at a time.`] }
    }

    let pack
    try {
        pack = JSON.parse(packFile.text)
    } catch (e) {
        return { pack: null, errors: [`${fileName(packFile)}: not valid JSON — ${e.message}`] }
    }

    const db = pack?.database
    if (db && typeof db === 'object' && typeof db.file === 'string' && db.sql === undefined) {
        const sqlFile = sqls.find(f => fileName(f) === db.file)
        if (!sqlFile) {
            return {
                pack: null,
                errors: [`database: pack.json uses "${db.file}", but that file wasn't dropped. Drop it together with pack.json, or drop the whole folder.`],
            }
        }
        return { pack, sql: sqlFile.text, errors: [] }
    }
    return { pack, sql: typeof db?.sql === 'string' ? db.sql : null, errors: [] }
}

/** Return a copy of the pack with its SQL inlined (the single-file bundle form). */
export function toBundle(pack, sql) {
    const { database, ...rest } = pack
    return { ...rest, database: { sql } }
}

/**
 * Full check: schema/rules, then the database loads, every solution runs and its result shows what the check expects.
 * @param {object} pack   parsed pack (database may be file or sql)
 * @param {string} sql    the database script
 * @param {(sql: string) => { exec(sql: string): any }} createEngine
 */
export async function checkPack(pack, sql, createEngine) {
    const { validatePack } = await import('./validatePack.js')
    const { resultShowsAnswer, expectedInResult } = await import('./answers.js')
    const { errors } = validatePack(pack)
    if (errors.length) return errors

    let engine
    try {
        engine = await createEngine(sql)
    } catch (e) {
        return [`database: the SQL failed to load — ${e.message}`]
    }

    const problems = []
    const tasks = [
        ...pack.tracks.flatMap(t => t.tasks.map(task => [`tracks › ${t.id} › ${task.id}`, task])),
        ['finale', pack.finale],
    ]
    for (const [where, task] of tasks) {
        try {
            const res = engine.exec(task.solution)
            if (!res.some(r => r.values.length)) problems.push(`${where} › solution: returns no rows`)
            else if (!resultShowsAnswer(res, task.check)) {
                const wanted = expectedInResult(task.check).map(g => g.map(v => JSON.stringify(v)).join(' or ')).join(', ')
                problems.push(`${where} › check: the solution's result doesn't show ${wanted}. ` +
                    'If the answer is worked out from the result, list the values it shows in "resultContains", or set it to false.')
            }
        } catch (e) {
            problems.push(`${where} › solution: ${e.message.split('\n')[0]}`)
        }
    }
    engine.close?.()
    return problems
}
