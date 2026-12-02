import { defineStore } from 'pinia'
/** The parts of a pack that progress needs: track and task ids, in order. */
type PackOutline = { tracks: { id: string; tasks: { id: string }[] }[] }

/**
 * Version of the saved-progress format. Bump it when the shape changes and add a
 * step to `upgrade()`; saves from older versions are upgraded when loaded.
 *   0 (no `version` field): tasks may be keyed by position; `assisted` meant a hint or the solution.
 *   1: tasks keyed by slug; `assisted` means the solution was shown; adds `hintsUsed` and `finale`.
 *   2: adds `timeMs` to solves and `inProgress` (time spent on unsolved tasks and the finale).
 */
export const PROGRESS_VERSION = 2

/** How a task (or the finale) was solved. */
export interface SolveStats {
  /** ISO timestamp. */
  solvedAt: string
  /** The solution was shown before solving. */
  assisted: boolean
  /** How many hints were revealed. Absent in saves from before version 1. */
  hintsUsed?: number
  /** Active time spent before solving, in ms. Absent (unknown) in saves from before version 2. */
  timeMs?: number
}

export interface SolvedData extends SolveStats {
  solved: boolean
  /** The clue word found. */
  clue: string
}

/** trackId → taskSlug → solved data */
export type TrackProgress = Record<string, Record<string, SolvedData>>

/** Active time (ms) spent so far on things not solved yet. Cleared when they're solved or reset. */
export interface InProgress {
  /** trackId → taskSlug → ms */
  tracks: Record<string, Record<string, number>>
  finale?: number
}

export interface SavedProgress {
  version: typeof PROGRESS_VERSION
  tracks: TrackProgress
  caseSolved: boolean
  /** How the finale was solved; absent until it is (and in saves from before version 1). */
  finale?: SolveStats
  /** Absent when nothing is in progress. */
  inProgress?: InProgress
}

// Progress is saved per pack: { version, tracks: { [trackId]: { [taskSlug]: solvedData } }, caseSolved, finale, inProgress }
const keyFor = (packId: string) => `ghost-user:progress:${packId}`

// Before packs existed, progress lived in two global keys; it belongs to nexus-breach
const LEGACY_PACK = 'nexus-breach'
const LEGACY_PROGRESS = 'sql_escape_progress_v1'
const LEGACY_CASE = 'ghost-case-solved'

type StoredProgress = Partial<Omit<SavedProgress, 'version'>> & { version?: number }

function migrateLegacy(): StoredProgress | null {
  const tracks = JSON.parse(localStorage.getItem(LEGACY_PROGRESS) || 'null')
  if (!tracks) return null
  const data = { tracks, caseSolved: localStorage.getItem(LEGACY_CASE) === 'true' }
  localStorage.setItem(keyFor(LEGACY_PACK), JSON.stringify(data))
  localStorage.removeItem(LEGACY_PROGRESS)
  localStorage.removeItem(LEGACY_CASE)
  return data
}

function readStored(packId: string): StoredProgress | null {
  try {
    return (
      JSON.parse(localStorage.getItem(keyFor(packId)) || 'null') ?? (packId === LEGACY_PACK ? migrateLegacy() : null)
    )
  } catch {
    return null
  }
}

// Earlier versions keyed tasks by position (1, 2, 3…); convert those keys to the
// pack's task slugs. Unknown positions are dropped.
export function slugKeys(tracks: TrackProgress, pack?: PackOutline | null): TrackProgress {
  if (!pack) return tracks
  let changed = false
  const out: TrackProgress = {}
  for (const [trackId, tasks] of Object.entries(tracks)) {
    const order = pack.tracks.find((t) => t.id === trackId)?.tasks.map((t) => t.id) ?? []
    out[trackId] = {}
    for (const [key, data] of Object.entries(tasks)) {
      if (/^\d+$/.test(key)) {
        changed = true
        const slug = order[Number(key) - 1]
        if (slug) out[trackId][slug] = data
      } else {
        out[trackId][key] = data
      }
    }
  }
  return changed ? out : tracks
}

/**
 * Bring a save up to the current version. Version 0 tasks may be keyed by position,
 * which needs the pack to convert; without it they're left as they are.
 */
export function upgrade(stored: StoredProgress | null, pack?: PackOutline | null): SavedProgress {
  const tracks = stored?.tracks ?? {}
  const { finale, inProgress } = stored ?? {}
  // Version 1 → 2 only added fields, so there's nothing to convert
  return {
    version: PROGRESS_VERSION,
    tracks: (stored?.version ?? 0) < 1 ? slugKeys(tracks, pack) : tracks,
    caseSolved: !!stored?.caseSolved,
    ...(finale && { finale }),
    ...(inProgress && { inProgress }),
  }
}

/** Time on something unsolved is only kept from one second up. */
const MIN_SAVED_MS = 1000

const hasTimes = (p: InProgress) => p.finale !== undefined || Object.values(p.tracks).some((t) => Object.keys(t).length)

/** A pack's saved progress, upgraded to the current version (not written back). */
export function loadProgress(packId: string): SavedProgress {
  return upgrade(readStored(packId))
}

function save(state: ProgressState) {
  if (!state.packId) return
  const data: SavedProgress = {
    version: PROGRESS_VERSION,
    tracks: state.tracks,
    caseSolved: state.caseSolved,
    ...(state.finale && { finale: state.finale }),
    ...(hasTimes(state.inProgress) && { inProgress: state.inProgress }),
  }
  try {
    localStorage.setItem(keyFor(state.packId), JSON.stringify(data))
  } catch {}
}

interface ProgressState extends Omit<SavedProgress, 'version' | 'inProgress'> {
  packId: string | null
  inProgress: InProgress
}

export const useProgressStore = defineStore('progress', {
  state: (): ProgressState => ({
    packId: null,
    tracks: {},
    caseSolved: false,
    finale: undefined,
    inProgress: { tracks: {} },
  }),

  actions: {
    // ── Switch to a pack's saved progress. With the pack, an older save is
    // upgraded (including position keys) and written back.
    usePack(packId: string, pack: PackOutline | null = null) {
      const stored = readStored(packId)
      const saved = upgrade(stored, pack)
      this.packId = packId
      this.tracks = saved.tracks
      this.caseSolved = saved.caseSolved
      this.finale = saved.finale
      this.inProgress = saved.inProgress ?? { tracks: {} }
      if (stored && pack && stored.version !== PROGRESS_VERSION) save(this.$state)
    },

    // ── Mark a task solved — accepts optional meta { clue, assisted, hintsUsed, solvedAt, timeMs }
    markSolved(mode: string, id: string, meta: Partial<Omit<SolvedData, 'solved'>> = {}) {
      this.tracks[mode] ??= {}
      this.tracks[mode][id] = {
        solved: true,
        clue: meta.clue || '',
        assisted: meta.assisted || false,
        hintsUsed: meta.hintsUsed ?? 0,
        solvedAt: meta.solvedAt || new Date().toISOString(),
        ...(meta.timeMs !== undefined && { timeMs: Math.round(meta.timeMs) }),
      }
      delete this.inProgress.tracks[mode]?.[id]
      save(this.$state)
    },

    // ── Time spent so far on an unsolved task (0 if none saved)
    timeSpent(mode: string, id: string): number {
      return this.inProgress.tracks[mode]?.[id] ?? 0
    },

    // ── Save time spent on an unsolved task; under a second removes it (e.g. just after a reset)
    saveTimeSpent(mode: string, id: string, ms: number) {
      if (this.isSolved(mode, id)) return
      const times = this.inProgress.tracks
      if (ms >= MIN_SAVED_MS) (times[mode] ??= {})[id] = Math.round(ms)
      else if (times[mode]) {
        delete times[mode][id]
        if (!Object.keys(times[mode]).length) delete times[mode]
      }
      save(this.$state)
    },

    // ── Sum of the known solve times in a track (tasks solved before times were recorded don't count)
    trackTime(mode: string): number {
      return Object.values(this.tracks[mode] ?? {}).reduce((sum, t) => sum + (t?.solved ? (t.timeMs ?? 0) : 0), 0)
    },

    finaleTimeSpent(): number {
      return this.inProgress.finale ?? 0
    },

    saveFinaleTimeSpent(ms: number) {
      if (this.caseSolved) return
      if (ms >= MIN_SAVED_MS) this.inProgress.finale = Math.round(ms)
      else delete this.inProgress.finale
      save(this.$state)
    },

    isSolved(mode: string, id: string): boolean {
      return !!this.tracks[mode]?.[id]?.solved
    },

    // ── Returns the full saved object for a task, or null
    getSolvedData(mode: string, id: string): SolvedData | null {
      return this.tracks[mode]?.[id] || null
    },

    // ── Count how many tasks are solved in a track
    countSolved(mode: string): number {
      return Object.values(this.tracks[mode] ?? {}).filter((v) => v?.solved).length
    },

    // ── Clear the given tasks (e.g. "reset progress to here": a task and every
    // later one). The finale needs every track, so the case re-opens.
    resetTasks(mode: string, taskIds: string[]) {
      if (!this.tracks[mode]) return
      this.tracks[mode] = Object.fromEntries(
        Object.entries(this.tracks[mode]).filter(([taskId]) => !taskIds.includes(taskId)),
      )
      const times = this.inProgress.tracks[mode]
      if (times) taskIds.forEach((id) => delete times[id])
      this.reopenCase()
    },

    // ── Reset one track, or every track when no mode is given.
    // The finale needs every track, so any reset re-opens the case.
    reset(mode?: string) {
      if (mode) {
        this.tracks[mode] = {}
        delete this.inProgress.tracks[mode]
      } else {
        this.tracks = {}
        this.inProgress.tracks = {}
      }
      this.reopenCase()
    },

    // Every reset ends here: the case, the finale's result and its time are cleared, then saved
    reopenCase() {
      this.caseSolved = false
      this.finale = undefined
      delete this.inProgress.finale
      save(this.$state)
    },

    markCaseSolved(meta: Partial<SolveStats> = {}) {
      this.caseSolved = true
      this.finale = {
        assisted: meta.assisted || false,
        hintsUsed: meta.hintsUsed ?? 0,
        solvedAt: meta.solvedAt || new Date().toISOString(),
        ...(meta.timeMs !== undefined && { timeMs: Math.round(meta.timeMs) }),
      }
      delete this.inProgress.finale
      save(this.$state)
    },

    isCaseSolved(): boolean {
      return this.caseSolved
    },
  },
})
