// Answer normalisation and checking, shared by pack validation and the task screens.
//
// Agreed rules: trim; case-insensitive by default; numbers compare by value
// (8 == 8.0) ignoring thousands separators (436,200 == 436200); spaces around
// : , / - are ignored in text ("4 : 3" == "4:3").

import type { ResultSet } from '../engine/types'
import type { AnswerValue, Check } from './types'

const NUMBER = /^[-+]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$|^[-+]?\.\d+$/

/** Parse a learner/author value as a number, or null if it isn't one. */
export function parseNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (value === null || value === undefined) return null
  const s = String(value).trim()
  if (!NUMBER.test(s)) return null
  return Number(s.replace(/,/g, ''))
}

/** Canonical text form used for comparison. */
export function normalizeText(value: unknown, { caseSensitive = false } = {}): string {
  const s = String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*([:,/-])\s*/g, '$1')
  return caseSensitive ? s : s.toLowerCase()
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Does the learner's typed answer match a task's `check`?
 * Numeric answers compare by value (within `tolerance`); text answers compare
 * after normalisation. `accept` lists genuine alternatives.
 */
export function checkAnswer(input: unknown, check: Check): boolean {
  if (input === null || input === undefined || String(input).trim() === '') return false
  const expected = [check.answer, ...(check.accept ?? [])]
  return expected.some((exp) => {
    const n = parseNumber(exp)
    if (n !== null) {
      const got = parseNumber(input)
      return got !== null && Math.abs(got - n) <= (check.tolerance ?? 0) + 1e-9
    }
    const opts = { caseSensitive: !!check.caseSensitive }
    return normalizeText(input, opts) === normalizeText(exp, opts)
  })
}

/**
 * What a task's query result should show, as groups of alternatives: every group
 * needs one value found. By default that's the answer (or an `accept` alternative);
 * `resultContains: [..]` lists values instead (for answers worked out from the
 * result, like "4:3" or a unit conversion); `resultContains: false` turns it off.
 */
export function expectedInResult(check: Check): AnswerValue[][] | null {
  if (check.resultContains === false) return null
  if (Array.isArray(check.resultContains)) return check.resultContains.map((v) => [v])
  return [[check.answer, ...(check.accept ?? [])]]
}

function resultHasValue(results: ResultSet[], value: AnswerValue, check: Check): boolean {
  const n = parseNumber(value)
  const cellCheck: Check = { answer: value, caseSensitive: check.caseSensitive, tolerance: check.tolerance }
  return results.some(
    ({ values }) =>
      (n !== null && Number.isInteger(n) && n >= 0 && values.length === n) ||
      values.some((row) =>
        row.some(
          (cell) =>
            cell !== null && (checkAnswer(cell, cellCheck) || (typeof cell === 'string' && revealsAnswer(cell, value))),
        ),
      ),
  )
}

/**
 * Does the learner's query result (the engine's result sets) show what the task
 * expects? A value counts as shown when a cell equals it, a text cell contains it
 * as a whole word or number, or — for whole numbers — a result set has that many rows.
 */
export function resultShowsAnswer(results: ResultSet[] | null | undefined, check: Check): boolean {
  const groups = expectedInResult(check)
  if (!groups) return true
  if (!Array.isArray(results) || !results.length) return false
  return groups.every((group) => group.some((value) => resultHasValue(results, value, check)))
}

/**
 * Does `text` give away `answer`? Numbers match any numeric token of equal value
 * ("e.g. 3.0" reveals 3; "18" doesn't reveal 8); text matches as a whole word/phrase.
 */
export function revealsAnswer(text: string, answer: AnswerValue): boolean {
  const n = parseNumber(answer)
  if (n !== null) {
    const tokens = String(text).match(/[-+]?\d[\d,]*(\.\d+)?/g) ?? []
    return tokens.some((t) => parseNumber(t) === n)
  }
  const needle = normalizeText(answer)
  if (!needle) return false
  const hay = normalizeText(text)
  return new RegExp(`(^|[^a-z0-9_])${escapeRegExp(needle)}($|[^a-z0-9_])`).test(hay)
}
