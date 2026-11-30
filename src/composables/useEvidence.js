// The evidence board: every clue in the active pack, with whether the player
// has found it yet. Shared by task pages, track-complete screens and the debrief.
import { computed } from 'vue'
import { useProgressStore } from '../stores/progressStore.js'
import { activePack } from '../packs/activePack.js'
import { basicTasks } from '../validators/basic.js'
import { advancedTasks } from '../validators/advanced.js'

const TRACKS = [
    { mode: 'basic', prefix: 'BAS', tasks: basicTasks },
    { mode: 'advanced', prefix: 'ADV', tasks: advancedTasks },
]

export function useEvidence() {
    const progress = useProgressStore()

    const clues = computed(() => TRACKS.flatMap(({ mode, prefix, tasks }) => {
        const trackTitle = activePack.tracks.find(t => t.id === mode)?.title ?? mode
        return tasks.map((t, i) => ({
            word: t.clue,
            evidence: t.evidence,
            needed: t.needed,
            mode,
            earned: progress.isSolved(mode, t.id),
            source: `${prefix} ${String(i + 1).padStart(2, '0')}`,
            location: `${trackTitle} · task ${i + 1}`,
        }))
    }))

    const byWord = computed(() => new Map(clues.value.map(c => [c.word, c])))

    return {
        clues,
        cluesFor: mode => computed(() => clues.value.filter(c => c.mode === mode)),
        findClue: word => byWord.value.get(word) ?? null,
        earnedCount: computed(() => clues.value.filter(c => c.earned).length),
    }
}
