// Browser-side reading of dropped or chosen files, including whole folders.
// Returns [{ name, size, text }] for .json and .sql files.

import type { PackFile } from './loadPack'

const WANTED = /\.(json|sql)$/i

interface FoundFile {
  file: File
  path: string
}

async function readFile(file: File, path = file.name): Promise<PackFile> {
  return { name: path, size: file.size, text: await file.text() }
}

// Walk a dropped directory entry (webkitGetAsEntry API)
function walkEntry(entry: FileSystemEntry, prefix = ''): Promise<FoundFile[]> {
  return new Promise((resolve) => {
    if (entry.isFile) {
      ;(entry as FileSystemFileEntry).file(
        (file) => resolve(WANTED.test(file.name) ? [{ file, path: prefix + file.name }] : []),
        () => resolve([]),
      )
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader()
      const all: FileSystemEntry[] = []
      const readBatch = () =>
        reader.readEntries(
          async (entries) => {
            if (!entries.length) {
              const nested = await Promise.all(all.map((e) => walkEntry(e, `${prefix}${entry.name}/`)))
              resolve(nested.flat())
            } else {
              all.push(...entries)
              readBatch()
            }
          },
          () => resolve([]),
        )
      readBatch()
    } else {
      resolve([])
    }
  })
}

/** From a drop event's DataTransfer (files and/or folders). */
export async function readDataTransfer(dataTransfer: DataTransfer): Promise<PackFile[]> {
  const entries = [...(dataTransfer.items ?? [])]
    .map((item) => item.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => !!e)
  if (entries.length) {
    const found = (await Promise.all(entries.map((e) => walkEntry(e)))).flat()
    return Promise.all(found.map(({ file, path }) => readFile(file, path)))
  }
  return readFileList(dataTransfer.files)
}

/** From an <input type="file"> FileList. */
export function readFileList(fileList: FileList | File[]): Promise<PackFile[]> {
  return Promise.all(
    [...fileList].filter((f) => WANTED.test(f.name)).map((f) => readFile(f, f.webkitRelativePath || f.name)),
  )
}

/** Offer a JSON object as a file download. */
export function downloadJson(data: unknown, filename: string): void {
  downloadText(JSON.stringify(data, null, 2) + '\n', filename)
}

/** Save text (or bytes) as a file, exactly as given. */
export function downloadText(text: BlobPart, filename: string, type = 'application/json'): void {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
