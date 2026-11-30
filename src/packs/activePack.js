// The pack the app currently plays. Temporary: the pack loader (next checklist
// item) will replace this static import with built-in and dropped-in packs.
import pack from '../../public/packs/nexus-breach/pack.json'
import { checkAnswer } from './answers.js'

export const activePack = pack

export const databaseUrl = `${import.meta.env.BASE_URL}packs/${pack.id}/${pack.database.file}`

export const DEFAULT_FEEDBACK = 'Incorrect. Re-examine your query results.'
export const DEFAULT_SUCCESS = 'Confirmed.'

/**
 * Adapt a pack track to the task shape the current views and router use
 * (numeric ids, clue word, validate()). Removed once routing is generic.
 */
export function legacyTasks(trackId) {
    const track = pack.tracks.find(t => t.id === trackId)
    if (!track) throw new Error(`Unknown track "${trackId}" in pack "${pack.id}"`)
    return track.tasks.map((task, i) => ({
        id: i + 1,
        slug: task.id,
        story: task.story,
        prompt: task.prompt,
        expectedAnswer: String(task.check.answer),
        clue: task.clue.word,
        evidence: task.clue.evidence,
        hints: task.hints,
        solution: task.solution,
        answerPlaceholder: task.answerPlaceholder,
        successMessage: task.successMessage ?? DEFAULT_SUCCESS,
        validate(_res, answer) {
            return checkAnswer(answer, task.check) || (task.feedback ?? DEFAULT_FEEDBACK)
        },
    }))
}
