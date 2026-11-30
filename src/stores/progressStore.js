import { defineStore } from 'pinia'

const STORAGE_KEY = 'sql_escape_progress_v1'

// Saved as { [trackId]: { [taskId]: solvedData } } — unchanged from earlier versions
function load() {
    try {
        const tracks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}
        return { tracks, caseSolved: localStorage.getItem('ghost-case-solved') === 'true' }
    } catch {
        return { tracks: {}, caseSolved: false }
    }
}

function save(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tracks))
    } catch {}
}

export const useProgressStore = defineStore('progress', {
    state: () => load(),

    actions: {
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
            this.clearCaseSolved()
            save(this.$state)
        },

        // ── Reset one track, or every track when no mode is given.
        // The finale needs every track, so any reset re-opens the case.
        reset(mode) {
            if (mode) this.tracks[mode] = {}
            else this.tracks = {}
            this.clearCaseSolved()
            save(this.$state)
        },
        clearCaseSolved() {
            this.caseSolved = false
            try { localStorage.removeItem('ghost-case-solved') } catch {}
        },
        markCaseSolved() {
            this.caseSolved = true
            try {
                localStorage.setItem('ghost-case-solved', 'true')
            } catch {}
        },

        isCaseSolved() {
            // Check in-memory state first, then fall back to localStorage
            // (handles page reload between final view and home view)
            if (this.caseSolved) return true
            try {
                return localStorage.getItem('ghost-case-solved') === 'true'
            } catch {
                return false
            }
        },
    },
})