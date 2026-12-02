// The evidence board: every clue in the active pack, with whether the player
// has found it yet. Shared by task pages, track-complete screens and the debrief.
import { computed } from 'vue'
import { useProgressStore } from '../stores/progressStore'
import { usePackStore } from '../stores/packStore'

export interface Clue {
  word: string
  evidence: string
  /** Referenced by a later prompt. */
  needed: boolean
  /** Track id. */
  mode: string
  earned: boolean
  /** Short label, e.g. "BAS 03". */
  source: string
  /** e.g. "Basic · task 3". */
  location: string
}

export function useEvidence() {
  const progress = useProgressStore()
  const packs = usePackStore()

  const clues = computed((): Clue[] =>
    packs.tracks.flatMap((track) =>
      track.tasks.map((t, i) => ({
        word: t.clue,
        evidence: t.evidence,
        needed: t.needed,
        mode: track.id,
        earned: progress.isSolved(track.id, t.id),
        source: `${track.prefix} ${String(i + 1).padStart(2, '0')}`,
        location: `${track.title} · task ${i + 1}`,
      })),
    ),
  )

  const byWord = computed(() => new Map(clues.value.map((c) => [c.word, c])))

  return {
    clues,
    cluesFor: (mode: string) => computed(() => clues.value.filter((c) => c.mode === mode)),
    findClue: (word: string) => byWord.value.get(word) ?? null,
    earnedCount: computed(() => clues.value.filter((c) => c.earned).length),
  }
}
