import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const projectRoot = path.resolve(import.meta.dirname, '..')
const cli = path.join(import.meta.dirname, 'validate-pack.js')

describe('pack:validate CLI', () => {
  it('checks a pack directory and runs every reference solution', () => {
    const result = spawnSync(process.execPath, [cli, path.join(projectRoot, 'public/packs/nexus-breach')], {
      cwd: projectRoot,
      encoding: 'utf8',
    })

    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout).toContain('Pack "nexus-breach" is valid.')
    expect(result.stdout).toMatch(/\d+ solutions passed\./)
  })

  it('shows usage and fails when the directory is missing', () => {
    const result = spawnSync(process.execPath, [cli], { cwd: projectRoot, encoding: 'utf8' })

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Usage: npm run pack:validate -- <pack-directory>')
  })

  it('fails when a reference solution no longer runs', () => {
    const source = path.join(projectRoot, 'public/packs/nexus-breach')
    const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'ghost-user-pack-'))
    const packPath = path.join(temporaryDirectory, 'pack.json')

    try {
      fs.copyFileSync(path.join(source, 'pack.json'), packPath)
      fs.copyFileSync(path.join(source, 'database.sql'), path.join(temporaryDirectory, 'database.sql'))
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'))
      pack.tracks[0].tasks[0].solution = 'SELECT missing_column FROM users'
      fs.writeFileSync(packPath, JSON.stringify(pack))

      const result = spawnSync(process.execPath, [cli, temporaryDirectory], {
        cwd: projectRoot,
        encoding: 'utf8',
      })

      expect(result.status).toBe(1)
      expect(result.stderr).toContain('tracks › basic › count-user-columns › solution:')
    } finally {
      fs.rmSync(temporaryDirectory, { recursive: true, force: true })
    }
  })
})
