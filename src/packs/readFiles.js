// Browser-side reading of dropped or chosen files, including whole folders.
// Returns [{ name, size, text }] for .json and .sql files.

const WANTED = /\.(json|sql)$/i

async function readFile(file, path = file.name) {
    return { name: path, size: file.size, text: await file.text() }
}

// Walk a dropped directory entry (webkitGetAsEntry API)
function walkEntry(entry, prefix = '') {
    return new Promise(resolve => {
        if (entry.isFile) {
            entry.file(file => resolve(WANTED.test(file.name) ? [{ file, path: prefix + file.name }] : []), () => resolve([]))
        } else if (entry.isDirectory) {
            const reader = entry.createReader()
            const all = []
            const readBatch = () => reader.readEntries(async entries => {
                if (!entries.length) {
                    const nested = await Promise.all(all.map(e => walkEntry(e, `${prefix}${entry.name}/`)))
                    resolve(nested.flat())
                } else {
                    all.push(...entries)
                    readBatch()
                }
            }, () => resolve([]))
            readBatch()
        } else {
            resolve([])
        }
    })
}

/** From a drop event's DataTransfer (files and/or folders). */
export async function readDataTransfer(dataTransfer) {
    const entries = [...(dataTransfer.items ?? [])]
        .map(item => item.webkitGetAsEntry?.())
        .filter(Boolean)
    if (entries.length) {
        const found = (await Promise.all(entries.map(e => walkEntry(e)))).flat()
        return Promise.all(found.map(({ file, path }) => readFile(file, path)))
    }
    return readFileList(dataTransfer.files)
}

/** From an <input type="file"> FileList. */
export function readFileList(fileList) {
    return Promise.all([...fileList].filter(f => WANTED.test(f.name)).map(f => readFile(f, f.webkitRelativePath || f.name)))
}

/** Offer a JSON object as a file download. */
export function downloadJson(data, filename) {
    downloadText(JSON.stringify(data, null, 2) + '\n', filename)
}

/** Save text (or bytes) as a file, exactly as given. */
export function downloadText(text, filename, type = 'application/json') {
    const blob = new Blob([text], { type })
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: filename })
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}
