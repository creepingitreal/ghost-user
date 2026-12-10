/**
 * Put `text` in place of doc[from, to), adding a space either side where it would
 * otherwise run into a neighbouring word. Returns the new text and the cursor after the insert.
 */
export function insertText(doc: string, from: number, to: number, text: string): { doc: string; cursor: number } {
  const before = doc.slice(0, from)
  const after = doc.slice(to)
  const lead = /[\w)]$/.test(before) ? ' ' : ''
  const trail = /^\w/.test(after) ? ' ' : ''
  const inserted = lead + text + trail
  return { doc: before + inserted + after, cursor: before.length + lead.length + text.length }
}
