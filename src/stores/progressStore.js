import { defineStore } from 'pinia'

// Progress is saved per pack: { tracks: { [trackId]: { [taskId]: solvedData } }, caseSolved }
const keyFor = packId => `ghost-user:progress:${packId}`

// Before packs existed, progress lived in two global keys; it belongs to nexus-breach
const LEGACY_PACK = 'nexus-breach'
const LEGACY_PROGRESS = 'sql_escape_progress_v1'
const LEGACY_CASE = 'ghost-case-solved'

function migrateLegacy() {
    const tracks = JSON.parse(localStorage.getItem(LEGACY_PROGRESS) || 'null')
    if (!tracks) return null
    const data = { tracks, caseSolved: localStorage.getItem(LEGACY_CASE) === 'true' }
    localStorage.setItem(keyFor(LEGACY_PACK), JSON.stringify(data))
    localStorage.removeItem(LEGACY_PROGRESS)
    localStorage.removeItem(LEGACY_CASE)
    return data
}

export function loadProgress(packId) {
    try {
        const saved = JSON.parse(localStorage.getItem(keyFor(packId)) || 'null')
            ?? (packId === LEGACY_PACK ? migrateLegacy() : null)
        return { tracks: saved?.tracks ?? {}, caseSolved: !!saved?.caseSolved }
    } catch {
        return { tracks: {}, caseSolved: false }
    }
}

function save(state) {
    if (!state.packId) return
    try {
        localStorage.setItem(keyFor(state.packId), JSON.stringify({ tracks: state.tracks, caseSolved: state.caseSolved }))
    } catch {}
}

export const useProgressStore = defineStore('progress', {
    state: () => ({ packId: null, tracks: {}, caseSolved: false }),

    actions: {
        // ── Switch to a pack's saved progress
        usePack(packId) {
            this.packId = packId
            Object.assign(this, loadProgress(packId))
        },

        // ── Mark a task solved — accepts optional meta { clue, assisted, solvedAt }
        markSolved(mode, id, meta = {}) {
            this.tracks[mode] ??= {}
            this.tracks[mode][id] = {
                solved:   true,
                clue:     meta.clue     || '',
                assisted: meta.assisted || false,
                solvedAt: meta.solvedAt || new Date().toISOString(),
            }
            save(this.$state)
        },

        isSolved(mode, id) {
            return !!this.tracks[mode]?.[id]?.solved
        },

        isUnlocked(mode, id) {
            if (id === 1) return true
            return !!this.tracks[mode]?.[id - 1]
        },

        // ── Returns the full saved object for a task, or null
        getSolvedData(mode, id) {
            return this.tracks[mode]?.[id] || null
        },

        // ── Count how many tasks are solved in a track
        countSolved(mode) {
            return Object.values(this.tracks[mode] ?? {}).filter(v => v?.solved).length
        },

        // ── Clear task `id` and every later task in the track, so the player
        // replays from there. The finale needs every track, so the case re-opens.
        resetFrom(mode, id) {
            if (!this.tracks[mode]) return
            this.tracks[mode] = Object.fromEntries(
                Object.entries(this.tracks[mode]).filter(([taskId]) => Number(taskId) < id))
            this.caseSolved = false
            save(this.$state)
        },

        // ── Reset one track, or every track when no mode is given.
        // The finale needs every track, so any reset re-opens the case.
        reset(mode) {
            if (mode) this.tracks[mode] = {}
            else this.tracks = {}
            this.caseSolved = false
            save(this.$state)
        },

        clearCaseSolved() {
            this.caseSolved = false
            save(this.$state)
        },

        markCaseSolved() {
            this.caseSolved = true
            save(this.$state)
        },

        isCaseSolved() {
            return this.caseSolved
        },
    },
})
