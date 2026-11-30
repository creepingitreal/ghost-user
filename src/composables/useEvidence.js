// The evidence board: every clue in the active pack, with whether the player
// has found it yet. Shared by task pages, track-complete screens and the debrief.
import { computed } from 'vue'
import { useProgressStore } from '../stores/progressStore.js'
import { usePackStore } from '../stores/packStore.js'

export function useEvidence() {
    const progress = useProgressStore()
    const packs = usePackStore()

    const clues = computed(() => packs.tracks.flatMap(track =>
        track.tasks.map((t, i) => ({
            word: t.clue,
            evidence: t.evidence,
            needed: t.needed,
            mode: track.id,
            earned: progress.isSolved(track.id, t.id),
            source: `${track.prefix} ${String(i + 1).padStart(2, '0')}`,
            location: `${track.title} · task ${i + 1}`,
        }))))

    const byWord = computed(() => new Map(clues.value.map(c => [c.word, c])))

    return {
        clues,
        cluesFor: mode => computed(() => clues.value.filter(c => c.mode === mode)),
        findClue: word => byWord.value.get(word) ?? null,
        earnedCount: computed(() => clues.value.filter(c => c.earned).length),
    }
}
