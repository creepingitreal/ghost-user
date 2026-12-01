// Shapes of a content pack. The raw pack.json types mirror
// public/packs/pack.schema.json; Track and Task are the view model built from it.

/** An expected answer: text or a number. */
export type AnswerValue = string | number

export interface Check {
  answer: AnswerValue
  /** Genuine alternative answers. */
  accept?: AnswerValue[]
  caseSensitive?: boolean
  /** Allowed numeric difference for decimal answers. */
  tolerance?: number
  /** What the query result must show: default the answer, a list of values, or false to skip. */
  resultContains?: AnswerValue[] | false
}

export interface Clue {
  word: string
  /** One-line note added to the evidence board. */
  evidence: string
}

export interface PackTask {
  id: string
  story: string
  prompt: string
  clue: Clue
  /** 1 to 3 progressive hints. */
  hints: string[]
  solution: string
  check: Check
  answerPlaceholder?: string
  feedback?: string
  successMessage?: string
}

export interface PackTrack {
  id: string
  title: string
  level: string
  description: string
  skills?: string[]
  completion: { title: string; body: string }
  tasks: PackTask[]
}

export interface Finale {
  requires: 'all'
  id: string
  story: string
  prompt: string
  hints: string[]
  solution: string
  check: Check
  answerPlaceholder?: string
  feedback?: string
  victory: { eyebrow: string; title: string; message: string }
}

export interface PackStat {
  label: string
  value: string
  resolvedValue?: string
  tone?: 'danger' | 'warning'
}

export interface Pack {
  $schema?: string
  formatVersion: number
  id: string
  version?: string
  meta: {
    title: string
    description: string
    author?: string
    estimatedMinutes?: number
    difficulty?: string
    tags?: string[]
  }
  /** A .sql file next to pack.json, or the SQL inlined (single-file bundle). */
  database: { file: string; sql?: never } | { sql: string; file?: never }
  ui: {
    teaser: string
    header: { eyebrow: string }
    status: { active: string; resolved: string }
    stats?: PackStat[]
    briefing: { title: string; resolvedTitle: string; body: string }
  }
  tracks: PackTrack[]
  finale: Finale
}

/** Any task with a solution and a check: a track task or the finale. */
export type Checkable = Pick<PackTask, 'id' | 'solution' | 'check'>

// ── View model ────────────────────────────────────────────────────────────────

export interface Task {
  id: string
  /** For display only ("Task 3 / 10"). */
  number: number
  story: string
  prompt: string
  clue: string
  evidence: string
  /** The clue word is referenced by a later prompt. */
  needed: boolean
  hints: string[]
  solution: string
  answerPlaceholder?: string
  successMessage: string
  check: Check
  /** true when correct, otherwise the feedback message. */
  validate(answer: string): true | string
}

export interface Track {
  id: string
  title: string
  level: string
  description: string
  skills: string[]
  completion: { title: string; body: string }
  position: number
  variant: 'primary' | 'secondary'
  /** Short label for evidence sources, e.g. "BAS". */
  prefix: string
  tasks: Task[]
}

export type IsSolved = (trackId: string, taskId: string) => boolean
