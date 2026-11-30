// The content pack currently being played, the list of built-in packs, and
// loading packs: built-in ones from public/packs/, or custom ones dropped in.
import { defineStore } from 'pinia'
import { buildTracks } from '../packs/packModel.js'
import { useProgressStore } from './progressStore.js'

const ACTIVE_KEY = 'ghost-user:active-pack'          // last built-in pack opened
const CUSTOM_KEY = 'ghost-user:custom-packs'         // dropped packs, kept for this browser session
const CUSTOM_ACTIVE_KEY = 'ghost-user:custom-active' // id of the dropped pack in play, if any
export const DEFAULT_PACK = 'nexus-breach'

const packsUrl = path => `${import.meta.env.BASE_URL}packs/${path}`

/** Fetch a built-in pack shipped in public/packs/<id>/. */
export async function fetchBuiltinPack(id) {
    const res = await fetch(packsUrl(`${id}/pack.json`))
    if (!res.ok) throw new Error(`Couldn't load pack "${id}" (${res.status})`)
    return res.json()
}

/** The pack's database script, whether inlined or a file next to pack.json. */
export async function fetchPackSql(pack) {
    if (pack.database.sql) return pack.database.sql
    const res = await fetch(packsUrl(`${pack.id}/${pack.database.file}`))
    if (!res.ok) throw new Error(`Failed to load the pack database (${res.status})`)
    return res.text()
}

export const usePackStore = defineStore('pack', {
    state: () => ({
        pack: null,
        source: 'builtin',      // 'builtin' | 'custom'
        customs: [],            // dropped packs for this session (SQL inlined), kept while switching
        index: [],              // built-in packs: [{ id, title, description, teaser, … }]
        customSaved: true,      // false if the dropped pack was too big to keep for the session
    }),

    getters: {
        tracks: state => (state.pack ? buildTracks(state.pack) : []),
        finale: state => state.pack?.finale ?? null,
        ui: state => state.pack?.ui ?? null,
        meta: state => state.pack?.meta ?? null,
        isCustom: state => state.source === 'custom',
        // A dropped pack using a built-in pack's id replaces it for the session
        replacesBuiltin: state => state.source === 'custom' && state.index.some(e => e.id === state.pack?.id),
    },

    actions: {
        setPack(pack, source = 'builtin') {
            this.pack = pack
            this.source = source
            useProgressStore().usePack(pack.id, pack)
        },

        track(id) {
            return this.tracks.find(t => t.id === id) ?? null
        },

        tasks(trackId) {
            return this.track(trackId)?.tasks ?? []
        },

        async loadIndex() {
            try {
                const res = await fetch(packsUrl('index.json'))
                this.index = res.ok ? await res.json() : []
            } catch {
                this.index = []
            }
        },

        async openBuiltin(id) {
            this.setPack(await fetchBuiltinPack(id), 'builtin')
            try {
                localStorage.setItem(ACTIVE_KEY, id)
                sessionStorage.removeItem(CUSTOM_ACTIVE_KEY)
            } catch {}
        },

        saveCustoms() {
            try {
                sessionStorage.setItem(CUSTOM_KEY, JSON.stringify(this.customs))
                this.customSaved = true
            } catch {
                // Over the browser's session storage quota: playable now, gone on reload
                this.customSaved = false
            }
        },

        /** Add a checked custom pack (SQL inlined) — replacing one with the same id — and play it. */
        addCustom(pack) {
            this.customs = [pack, ...this.customs.filter(p => p.id !== pack.id)]
            this.saveCustoms()
            this.openCustom(pack.id)
        },

        /** Play one of this session's dropped packs. */
        openCustom(id) {
            const pack = this.customs.find(p => p.id === id)
            if (!pack) return
            this.setPack(pack, 'custom')
            try { sessionStorage.setItem(CUSTOM_ACTIVE_KEY, id) } catch {}
        },

        /** Forget a dropped pack; if it was in play, return to a built-in pack. */
        async removeCustom(id) {
            const wasActive = this.isCustom && this.pack?.id === id
            this.customs = this.customs.filter(p => p.id !== id)
            this.saveCustoms()
            if (wasActive) await this.openBuiltin(this.index[0]?.id ?? DEFAULT_PACK)
        },

        /** Open a pack named in a URL: a dropped pack from this session, else a built-in one. */
        async openPackById(id) {
            if (this.customs.some(p => p.id === id)) {
                this.openCustom(id)
                return true
            }
            if (!this.index.some(e => e.id === id)) return false
            try {
                await this.openBuiltin(id)
                return true
            } catch {
                return false
            }
        },

        /** On start-up: this session's dropped pack if one was in play, else the last built-in pack. */
        async restore() {
            await this.loadIndex()
            try {
                this.customs = JSON.parse(sessionStorage.getItem(CUSTOM_KEY) || '[]')
                const activeId = sessionStorage.getItem(CUSTOM_ACTIVE_KEY)
                const active = this.customs.find(p => p.id === activeId)
                if (active) return this.setPack(active, 'custom')
            } catch {}
            let id = DEFAULT_PACK
            try { id = localStorage.getItem(ACTIVE_KEY) || DEFAULT_PACK } catch {}
            if (!this.index.some(e => e.id === id)) id = this.index[0]?.id ?? DEFAULT_PACK
            await this.openBuiltin(id)
        },
    },
})
