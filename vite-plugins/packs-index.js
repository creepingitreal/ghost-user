// Generates packs/index.json — the list of built-in content packs — by scanning
// public/packs/*/pack.json. Served on the fly in dev, emitted at build time,
// so adding a pack is just adding a folder.
import fs from 'node:fs'
import path from 'node:path'

// Built-in packs shown first on the case picker, in this order; any others follow by title
const ORDER = ['nexus-breach', 'double-charge']
const rank = id => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length)

function readIndex(packsDir) {
    if (!fs.existsSync(packsDir)) return []
    return fs.readdirSync(packsDir, { withFileTypes: true })
        .filter(d => d.isDirectory() && fs.existsSync(path.join(packsDir, d.name, 'pack.json')))
        .map(d => {
            const pack = JSON.parse(fs.readFileSync(path.join(packsDir, d.name, 'pack.json'), 'utf8'))
            if (pack.id !== d.name) {
                console.warn(`[packs-index] public/packs/${d.name}: pack id "${pack.id}" should match its folder name`)
            }
            return {
                id: pack.id,
                version: pack.version,
                ...pack.meta,
                teaser: pack.ui?.teaser,
                taskCount: (pack.tracks ?? []).reduce((n, t) => n + (t.tasks?.length ?? 0), 0),
            }
        })
        .sort((a, b) => rank(a.id) - rank(b.id) || a.title.localeCompare(b.title))
}

export default function packsIndex() {
    let packsDir
    let base = '/'

    return {
        name: 'packs-index',

        configResolved(config) {
            base = config.base
            packsDir = path.join(config.publicDir, 'packs')
        },

        configureServer(server) {
            server.middlewares.use(`${base}packs/index.json`, (_req, res) => {
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify(readIndex(packsDir)))
            })
        },

        generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'packs/index.json',
                source: JSON.stringify(readIndex(packsDir)),
            })
        },
    }
}
