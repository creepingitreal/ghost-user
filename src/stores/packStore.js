// The content pack currently being played, and its track/task view model.
import { defineStore } from 'pinia'
import { buildTracks } from '../packs/packModel.js'

export const usePackStore = defineStore('pack', {
    state: () => ({
        pack: null,
    }),

    getters: {
        tracks: state => (state.pack ? buildTracks(state.pack) : []),
        finale: state => state.pack?.finale ?? null,
        ui: state => state.pack?.ui ?? null,
        meta: state => state.pack?.meta ?? null,
    },

    actions: {
        setPack(pack) {
            this.pack = pack
        },

        track(id) {
            return this.tracks.find(t => t.id === id) ?? null
        },

        tasks(trackId) {
            return this.track(trackId)?.tasks ?? []
        },
    },
})

/** Fetch a built-in pack shipped in public/packs/<id>/. */
export async function fetchBuiltinPack(id) {
    const res = await fetch(`${import.meta.env.BASE_URL}packs/${id}/pack.json`)
    if (!res.ok) throw new Error(`Couldn't load pack "${id}" (${res.status})`)
    return res.json()
}
