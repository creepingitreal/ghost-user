// View model for a content pack: turns pack.json into the track and task objects
// the screens use. Pure functions, so they can be unit-tested without Vue.
import { checkAnswer } from './answers.js'
import { neededClueWords } from './clueRefs.js'

export const DEFAULT_FEEDBACK = 'Incorrect. Re-examine your query results.'
export const DEFAULT_SUCCESS = 'Confirmed.'

/**
 * @returns {Array<{
 *   id, title, level, description, skills, completion,
 *   position, variant, prefix, tasks: Array<object>
 * }>}
 */
export function buildTracks(pack) {
    const needed = neededClueWords(pack)
    return pack.tracks.map((track, position) => ({
        id: track.id,
        title: track.title,
        level: track.level,
        description: track.description,
        skills: track.skills ?? [],
        completion: track.completion,
        position,
        // Styling alternates by position (green, amber, green…)
        variant: position % 2 === 0 ? 'primary' : 'secondary',
        // Short label for evidence sources, e.g. "BAS 01"
        prefix: track.level.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || `T${position + 1}`,
        tasks: track.tasks.map((task, i) => buildTask(task, i, needed)),
    }))
}

function buildTask(task, index, needed) {
    return {
        id: index + 1,
        slug: task.id,
        story: task.story,
        prompt: task.prompt,
        clue: task.clue.word,
        evidence: task.clue.evidence,
        needed: needed.has(task.clue.word),
        hints: task.hints,
        solution: task.solution,
        answerPlaceholder: task.answerPlaceholder,
        successMessage: task.successMessage ?? DEFAULT_SUCCESS,
        check: task.check,
        validate(answer) {
            return checkAnswer(answer, task.check) || (task.feedback ?? DEFAULT_FEEDBACK)
        },
    }
}
