export type ClueTextPart = { text: string; ref?: never } | { ref: string; text?: never }

// [CLUE] references in pack text, e.g. "the first contact in [ORIGIN]".
export const CLUE_REF = /\[([A-Z][A-Z0-9_-]*)\]/g

/** Split text into [{ text }] and [{ ref: 'ORIGIN' }] parts for rendering. */
export function splitClueRefs(text = ''): ClueTextPart[] {
  const parts: ClueTextPart[] = []
  let last = 0
  for (const m of String(text).matchAll(CLUE_REF)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) })
    parts.push({ ref: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

/**
 * Clue words a later question depends on: those referenced in any task's or
 * the finale's prompt. These are flagged "Needed later" on the evidence board.
 */
export function neededClueWords(pack: {
  tracks?: { tasks?: { prompt?: string }[] }[]
  finale?: { prompt?: string }
}): Set<string> {
  const prompts = [...(pack.tracks ?? []).flatMap((t) => t.tasks ?? []), pack.finale]
    .map((t) => t?.prompt)
    .filter((p) => typeof p === 'string')
  return new Set(prompts.flatMap((p) => [...p.matchAll(CLUE_REF)].map((m) => m[1])))
}
