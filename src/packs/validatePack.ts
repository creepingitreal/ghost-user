// Validates a content pack against pack.schema.json plus rules a JSON Schema
// can't express, and turns errors into readable, author-friendly messages.

import Ajv, { type ErrorObject, type ValidateFunction } from 'ajv'
import schema from '../../public/packs/pack.schema.json'
import { parseNumber, revealsAnswer } from './answers'
import { CLUE_REF } from './clueRefs'
import type { AnswerValue, Pack, PackTask } from './types'

type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T
// Not yet validated: any field may be missing. Wrong types are caught by the
// schema, and the rules below guard with typeof / Array.isArray before use.
type UncheckedPack = DeepPartial<Pack>
type UncheckedTask = DeepPartial<PackTask>
type Path = (string | number)[]

export const SUPPORTED_FORMAT_VERSION = 1

// Used in URLs: /<pack>/final, and old /<pack>/hq links redirect to HQ (/<pack>)
const RESERVED_TRACK_IDS = ['hq', 'final']
// Top-level app pages share the URL space with pack ids (/guide vs /<pack>)
export const RESERVED_PACK_IDS = ['guide', 'about', 'how-to-play']

let _validate: ValidateFunction | null = null
function getValidator(): ValidateFunction {
  // verbose: errors carry their schema, used for "did you mean" suggestions.
  // allowUnionTypes: `answer` is intentionally text or a number.
  _validate ??= new Ajv({ allErrors: true, verbose: true, allowUnionTypes: true }).compile(schema)
  return _validate
}

/** @param input  parsed pack.json / bundle */
export function validatePack(input: unknown): { valid: boolean; errors: string[] } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['pack: must be a JSON object'] }
  }
  const pack = input as UncheckedPack

  if (
    typeof pack.formatVersion === 'number' &&
    Number.isInteger(pack.formatVersion) &&
    pack.formatVersion > SUPPORTED_FORMAT_VERSION
  ) {
    return {
      valid: false,
      errors: [
        `formatVersion: this pack uses format version ${pack.formatVersion}, but this app supports up to version ${SUPPORTED_FORMAT_VERSION}. Update the app to load it.`,
      ],
    }
  }

  const validate = getValidator()
  // `if` errors only repeat the failing `then` rule beneath them
  const schemaErrors = validate(pack)
    ? []
    : (validate.errors ?? []).filter((e) => e.keyword !== 'if').map((e) => formatSchemaError(e, pack))
  const errors = [...new Set([...schemaErrors, ...semanticErrors(pack)])]
  return { valid: errors.length === 0, errors }
}

// ── Rules beyond the schema ───────────────────────────────────────────────────
function semanticErrors(pack: UncheckedPack): string[] {
  const errors: string[] = []
  const tracks = Array.isArray(pack.tracks) ? pack.tracks : []

  if (typeof pack.id === 'string' && RESERVED_PACK_IDS.includes(pack.id)) {
    errors.push(`pack: id "${pack.id}" is reserved (it's part of the app's URLs) — choose another`)
  }

  const trackIds = new Map<string, number>()
  tracks.forEach((track, i) => {
    if (typeof track?.id !== 'string') return
    if (RESERVED_TRACK_IDS.includes(track.id)) {
      errors.push(
        `${label(pack, ['tracks', i])}: track id "${track.id}" is reserved (it's part of the app's URLs) — choose another`,
      )
    }
    if (trackIds.has(track.id)) {
      errors.push(
        `${label(pack, ['tracks', i])}: duplicate track id "${track.id}" (also used by tracks[${trackIds.get(track.id)}])`,
      )
    } else trackIds.set(track.id, i)
  })

  // Task ids are unique across the whole pack (tracks + finale), so progress
  // and evidence can always refer to a task by id alone.
  const taskIds = new Map<string, Path>()
  const claim = (id: unknown, path: Path) => {
    if (typeof id !== 'string') return
    if (taskIds.has(id)) {
      errors.push(`${label(pack, path)}: duplicate task id "${id}" (also used by ${label(pack, taskIds.get(id)!)})`)
    } else taskIds.set(id, path)
  }

  tracks.forEach((track, ti) => {
    ;(Array.isArray(track?.tasks) ? track.tasks : []).forEach((task, ki) => {
      const path: Path = ['tracks', ti, 'tasks', ki]
      claim(task?.id, path)
      errors.push(...checkRules(pack, task, path))
    })
  })

  if (pack.finale && typeof pack.finale === 'object') {
    claim(pack.finale.id, ['finale'])
    errors.push(...checkRules(pack, pack.finale, ['finale']))
  }

  errors.push(...clueReferenceErrors(pack, tracks))

  return errors
}

function checkRules(pack: UncheckedPack, task: UncheckedTask | undefined, path: Path): string[] {
  const errors: string[] = []
  const check = task?.check
  if (!check || check.answer === undefined) return errors
  const answers = [check.answer, ...(Array.isArray(check.accept) ? check.accept : [])] as AnswerValue[]

  const placeholder = task.answerPlaceholder
  if (typeof placeholder === 'string') {
    const revealed = answers.find((a) => revealsAnswer(placeholder, a))
    if (revealed !== undefined) {
      errors.push(`${label(pack, [...path, 'answerPlaceholder'])}: must not reveal the answer ("${revealed}")`)
    }
  }

  if (check.tolerance !== undefined && parseNumber(check.answer) === null) {
    errors.push(
      `${label(pack, [...path, 'check', 'tolerance'])}: only applies to numeric answers, but the answer is "${check.answer}"`,
    )
  }

  return errors
}

// [CLUE] references must name a real clue word, and may not point at a clue
// later in the same track (it could never be found yet). Clues from other tracks
// are fine: tracks can be played in any order. Hints may not reference clues at
// all — they guide the query; the prompt names the clues a task needs.
type Position = { ti: number; ki: number }

function clueReferenceErrors(pack: UncheckedPack, tracks: DeepPartial<Pack['tracks']>): string[] {
  const errors: string[] = []
  const owner = new Map<string, Position>() // clue word → { track index, task index }
  const items: [UncheckedTask | undefined, Path, Position | null][] = []
  tracks.forEach((track, ti) => {
    ;(Array.isArray(track?.tasks) ? track.tasks : []).forEach((task, ki) => {
      if (typeof task?.clue?.word === 'string') owner.set(task.clue.word, { ti, ki })
      items.push([task, ['tracks', ti, 'tasks', ki], { ti, ki }])
    })
  })
  if (pack.finale && typeof pack.finale === 'object') items.push([pack.finale, ['finale'], null])

  for (const [task, path, pos] of items) {
    const fields: [string, unknown][] = [
      ['story', task?.story],
      ['prompt', task?.prompt],
      ['clue › evidence', task?.clue?.evidence],
      ...(Array.isArray(task?.hints) ? task.hints.map((h, i): [string, unknown] => [`hints[${i}]`, h]) : []),
    ]
    for (const [field, text] of fields) {
      if (typeof text !== 'string') continue
      for (const [, word] of text.matchAll(CLUE_REF)) {
        const ref = owner.get(word)
        const where = `${label(pack, path)} › ${field}`
        if (field.startsWith('hints')) {
          errors.push(
            `${where}: hints should guide the query, not reference clues — name [${word}] in the prompt instead`,
          )
        } else if (!ref) {
          errors.push(`${where}: references unknown clue [${word}]`)
        } else if (pos && ref.ti === pos.ti && ref.ki >= pos.ki) {
          errors.push(
            `${where}: references [${word}], which is only found ${ref.ki === pos.ki ? 'by solving this task' : 'later in this track'}`,
          )
        }
      }
    }
  }
  return errors
}

// ── Error formatting ──────────────────────────────────────────────────────────

// Turns ['tracks', 0, 'tasks', 2, 'hints'] into `tracks[0] (basic) › tasks[2] (count-shell-accounts) › hints`
function label(pack: UncheckedPack, segments: Path): string {
  if (!segments.length) return 'pack'
  const parts: string[] = []
  let node: unknown = pack
  for (const seg of segments) {
    node = (node as Record<string | number, unknown> | undefined)?.[seg]
    if (typeof seg === 'number') {
      const id = (node as { id?: unknown } | undefined)?.id
      const suffix = typeof id === 'string' ? ` (${id})` : ''
      parts[parts.length - 1] += `[${seg}]${suffix}`
    } else parts.push(seg)
  }
  return parts.join(' › ')
}

const pathSegments = (instancePath: string): Path =>
  instancePath
    .split('/')
    .slice(1)
    .map((s) => (/^\d+$/.test(s) ? Number(s) : s.replace(/~1/g, '/').replace(/~0/g, '~')))

const TYPE_NAMES: Record<string, string> = {
  string: 'text',
  number: 'a number',
  integer: 'a whole number',
  boolean: 'true or false',
  array: 'a list',
  object: 'an object',
}
const typeName = (t: string | string[]) =>
  Array.isArray(t) ? t.map((x) => TYPE_NAMES[x] ?? x).join(' or ') : (TYPE_NAMES[t] ?? t)

function patternMessage(pattern: string): string {
  if (pattern.startsWith('^[a-z0-9]+'))
    return 'must be lowercase letters, numbers and single hyphens, e.g. "count-shell-accounts"'
  if (pattern.includes('\\.sql$')) return 'must be a .sql file name next to pack.json, e.g. "database.sql"'
  if (pattern.startsWith('^\\d+\\.\\d+')) return 'must look like 1.0.0'
  return `must match ${pattern}`
}

function formatSchemaError(err: ErrorObject, pack: UncheckedPack): string {
  const segs = pathSegments(err.instancePath)
  const where = label(pack, segs)
  const p = err.params
  switch (err.keyword) {
    case 'required':
      return `${where}: missing required field "${p.missingProperty}"`
    case 'additionalProperties': {
      const known = Object.keys(err.parentSchema?.properties ?? {})
      const guess = closest(p.additionalProperty, known)
      return `${where}: unknown field "${p.additionalProperty}"${guess ? ` — did you mean "${guess}"?` : ''}`
    }
    case 'type':
      if (segs.at(-1) === 'resultContains') return `${where}: must be false or a list of values`
      return `${where}: must be ${typeName(p.type)}`
    case 'minLength':
      return `${where}: must not be empty`
    case 'minItems':
    case 'maxItems': {
      const s = err.parentSchema
      if (s?.minItems !== undefined && s?.maxItems !== undefined) {
        return `${where}: must have ${s.minItems}–${s.maxItems} items (has ${(err.data as unknown[] | undefined)?.length ?? 0})`
      }
      return err.keyword === 'minItems'
        ? `${where}: must have at least ${p.limit} item${p.limit === 1 ? '' : 's'}`
        : `${where}: must have at most ${p.limit} item${p.limit === 1 ? '' : 's'}`
    }
    case 'minProperties':
    case 'maxProperties':
      return `${where}: use exactly one of ${Object.keys(err.parentSchema?.properties ?? {})
        .map((k) => `"${k}"`)
        .join(' or ')}`
    case 'pattern':
      return `${where}: ${patternMessage(p.pattern)}`
    case 'enum':
      return `${where}: must be one of ${p.allowedValues.map((v: unknown) => `"${v}"`).join(', ')}`
    case 'minimum':
      return `${where}: must be at least ${p.limit}`
    case 'const':
      if (segs.at(-1) === 'resultContains') return `${where}: must be false or a list of values`
      return `${where}: must be ${JSON.stringify(p.allowedValue)}`
    case 'uniqueItems':
      return `${where}: must not contain duplicates`
    default:
      return `${where}: ${err.message}`
  }
}

// Suggest a known field for a likely typo (edit distance ≤ 2, e.g. "hint" → "hints")
function closest(word: string, candidates: string[]): string | null {
  let best: string | null = null
  let bestDist = 3
  for (const c of candidates) {
    const d = editDistance(word.toLowerCase(), c.toLowerCase())
    if (d < bestDist) {
      best = c
      bestDist = d
    }
  }
  return best
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return dp[a.length][b.length]
}
