// Minimal ZIP writer for "Download all": files are stored uncompressed, which
// every unzip tool reads, and keeps this small without a dependency.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
})

export function crc32(bytes) {
    let crc = 0xFFFFFFFF
    for (const b of bytes) crc = CRC_TABLE[(crc ^ b) & 0xFF] ^ (crc >>> 8)
    return (crc ^ 0xFFFFFFFF) >>> 0
}

// MS-DOS date/time, as ZIP stores it
function dosDateTime(date) {
    const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)
    const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
    return { time, day }
}

/**
 * Build a .zip from text files.
 * @param {{ name: string, text: string }[]} files  names may include folders, e.g. "my-case/pack.json"
 * @param {Date} [date]
 * @returns {Uint8Array}
 */
export function createZip(files, date = new Date()) {
    const enc = new TextEncoder()
    const { time, day } = dosDateTime(date)
    const locals = []
    const centrals = []
    let offset = 0

    for (const file of files) {
        const name = enc.encode(file.name)
        const data = enc.encode(file.text)
        const crc = crc32(data)

        const local = new DataView(new ArrayBuffer(30))
        local.setUint32(0, 0x04034B50, true)     // local file header
        local.setUint16(4, 20, true)             // version needed
        local.setUint16(6, 0x0800, true)         // UTF-8 names
        local.setUint16(8, 0, true)              // stored, no compression
        local.setUint16(10, time, true)
        local.setUint16(12, day, true)
        local.setUint32(14, crc, true)
        local.setUint32(18, data.length, true)
        local.setUint32(22, data.length, true)
        local.setUint16(26, name.length, true)
        locals.push(new Uint8Array(local.buffer), name, data)

        const central = new DataView(new ArrayBuffer(46))
        central.setUint32(0, 0x02014B50, true)   // central directory header
        central.setUint16(4, 20, true)           // version made by
        central.setUint16(6, 20, true)           // version needed
        central.setUint16(8, 0x0800, true)
        central.setUint16(12, time, true)
        central.setUint16(14, day, true)
        central.setUint32(16, crc, true)
        central.setUint32(20, data.length, true)
        central.setUint32(24, data.length, true)
        central.setUint16(28, name.length, true)
        central.setUint32(42, offset, true)      // where the local header starts
        centrals.push(new Uint8Array(central.buffer), name)

        offset += 30 + name.length + data.length
    }

    const centralSize = centrals.reduce((n, part) => n + part.length, 0)
    const end = new DataView(new ArrayBuffer(22))
    end.setUint32(0, 0x06054B50, true)           // end of central directory
    end.setUint16(8, files.length, true)
    end.setUint16(10, files.length, true)
    end.setUint32(12, centralSize, true)
    end.setUint32(16, offset, true)

    const parts = [...locals, ...centrals, new Uint8Array(end.buffer)]
    const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0))
    let at = 0
    for (const part of parts) { out.set(part, at); at += part.length }
    return out
}
