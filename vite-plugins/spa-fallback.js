// GitHub Pages has no server-side routing: an unknown path such as
// /ghost-user/nexus-breach/hq returns 404.html. Making 404.html a copy of
// index.html lets the app load and the router show the right screen.
import fs from 'node:fs'
import path from 'node:path'

export default function spaFallback() {
    let outDir
    return {
        name: 'spa-fallback',
        apply: 'build',
        configResolved(config) {
            outDir = path.resolve(config.root, config.build.outDir)
        },
        closeBundle() {
            const index = path.join(outDir, 'index.html')
            if (fs.existsSync(index)) fs.copyFileSync(index, path.join(outDir, '404.html'))
        },
    }
}
