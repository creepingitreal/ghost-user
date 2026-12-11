import fs from 'node:fs/promises'
import path from 'node:path'
import initSqlJs from 'sql.js'
import { createServer } from 'vite'

const projectRoot = path.resolve(import.meta.dirname, '..')

async function main() {
  const [directory, ...extraArgs] = globalThis.process.argv.slice(2)
  if (!directory || extraArgs.length) {
    throw new Error('Usage: npm run pack:validate -- <pack-directory>')
  }

  const packDirectory = path.resolve(directory)
  const stats = await fs.stat(packDirectory)
  if (!stats.isDirectory()) throw new Error(`Not a directory: ${directory}`)

  const entries = await fs.readdir(packDirectory, { withFileTypes: true })
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && /\.(json|sql)$/i.test(entry.name))
      .map(async (entry) => {
        const filePath = path.join(packDirectory, entry.name)
        const [fileStats, text] = await Promise.all([fs.stat(filePath), fs.readFile(filePath, 'utf8')])
        return { name: entry.name, size: fileStats.size, text }
      }),
  )

  const server = await createServer({
    configFile: false,
    root: projectRoot,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  })

  try {
    const [{ assemblePack, checkPack }, { createEngine }] = await Promise.all([
      server.ssrLoadModule('/src/packs/loadPack.ts'),
      server.ssrLoadModule('/src/engine/sqlEngine.ts'),
    ])
    const assembled = assemblePack(files)
    if (assembled.errors.length) throw new Error(assembled.errors.join('\n'))

    const SQL = await initSqlJs()
    const errors = await checkPack(assembled.pack, assembled.sql ?? '', (seedSql) => createEngine({ SQL, seedSql }))
    if (errors.length) throw new Error(errors.join('\n'))

    const pack = assembled.pack
    const solutionCount = pack.tracks.reduce((total, track) => total + track.tasks.length, 1)
    console.log(`Pack "${pack.id}" is valid. ${solutionCount} solutions passed.`)
  } finally {
    await server.close()
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`Pack validation failed:\n${message}`)
  globalThis.process.exitCode = 1
})
