import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createZip, crc32 } from './zip.js'

describe('crc32', () => {
    it('matches the standard check value', () => {
        expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xCBF43926)
    })
})

describe('createZip', () => {
    const files = [
        { name: 'my-case/pack.json', text: '{ "id": "my-case" }\n' },
        { name: 'my-case/database.sql', text: "INSERT INTO t VALUES ('café');\n" },
    ]

    it('starts with a local header and ends with the end-of-directory record', () => {
        const zip = createZip(files)
        const view = new DataView(zip.buffer)
        expect(view.getUint32(0, true)).toBe(0x04034B50)
        expect(view.getUint32(zip.length - 22, true)).toBe(0x06054B50)
        expect(view.getUint16(zip.length - 22 + 10, true)).toBe(2)
    })

    it('opens with the system unzip, with the same contents', () => {
        let unzip
        try { unzip = execFileSync('which', ['unzip']).toString().trim() } catch { return }
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gu-zip-'))
        try {
            const file = path.join(dir, 'pack.zip')
            fs.writeFileSync(file, createZip(files))
            execFileSync(unzip, ['-tq', file])
            execFileSync(unzip, ['-q', file, '-d', dir])
            for (const f of files) expect(fs.readFileSync(path.join(dir, f.name), 'utf8')).toBe(f.text)
        } finally {
            fs.rmSync(dir, { recursive: true, force: true })
        }
    })
})
