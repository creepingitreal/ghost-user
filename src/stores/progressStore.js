import { defineStore } from 'pinia'

const STORAGE_KEY = 'sql_escape_progress_v1'

function load() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { basic: {}, advanced: {} }
        return {
            ...data,
            caseSolved: localStorage.getItem('ghost-case-solved') === 'true',
        }
    } catch {
        return { basic: {}, advanced: {}, caseSolved: false }
    }
}

function save(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            basic:    state.basic,
            advanced: state.advanced,
        }))
    } catch {}
}

export const useProgressStore = defineStore('progress', {
    state: () => load(),

    actions: {
        // ── Mark a task solved — accepts optional meta { clue, assisted, solvedAt }
        markSolved(mode, id, meta = {}) {
            if (!this[mode]) this[mode] = {}
            this[mode][id] = {
                solved:   true,
                clue:     meta.clue     || '',
                assisted: meta.assisted || false,
                solvedAt: meta.solvedAt || new Date().toISOString(),
            }
            save(this.$state)
        },

        isSolved(mode, id) {
            return !!this[mode]?.[id]?.solved
        },

        isUnlocked(mode, id) {
            if (id === 1) return true
            return !!this[mode]?.[id - 1]
        },

        // ── Returns the full saved object for a task, or null
        getSolvedData(mode, id) {
            return this[mode]?.[id] || null
        },

        // ── Count how many tasks are solved in a track
        countSolved(mode) {
            if (!this[mode]) return 0
            return Object.values(this[mode]).filter(v => v?.solved).length
        },

        // ── Clear task `id` and every later task in the track, so the player
        // replays from there. The finale needs every track, so the case re-opens.
        resetFrom(mode, id) {
            if (!this[mode]) return
            this[mode] = Object.fromEntries(
                Object.entries(this[mode]).filter(([taskId]) => Number(taskId) < id))
            this.clearCaseSolved()
            save(this.$state)
        },

        // ── Reset — accepts optional mode to clear one track, or clears both
        reset(mode) {
            if (mode) {
                this[mode] = {}
                // The case can only be solved via the Advanced track
                if (mode === 'advanced') this.clearCaseSolved()
                save(this.$state)
            } else {
                this.basic      = {}
                this.advanced   = {}
                this.clearCaseSolved()
                save(this.$state)
            }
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