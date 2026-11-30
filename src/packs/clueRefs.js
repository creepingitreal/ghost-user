// [CLUE] references in pack text, e.g. "the first contact in [ORIGIN]".
export const CLUE_REF = /\[([A-Z][A-Z0-9_-]*)\]/g

/** Split text into [{ text }] and [{ ref: 'ORIGIN' }] parts for rendering. */
export function splitClueRefs(text = '') {
    const parts = []
    let last = 0
    for (const m of String(text).matchAll(CLUE_REF)) {
        if (m.index > last) parts.push({ text: text.slice(last, m.index) })
        parts.push({ ref: m[1] })
        last = m.index + m[0].length
    }
    if (last < text.length) parts.push({ text: text.slice(last) })
    return parts
}
