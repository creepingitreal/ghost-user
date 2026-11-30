import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePackStore } from './packStore.js'
import minimal from '../packs/fixtures/minimal-pack.json'

const storage = () => {
    const data = new Map()
    return {
        getItem: k => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => data.set(k, String(v)),
        removeItem: k => data.delete(k),
    }
}
const pack = (id, title = id) => ({ ...structuredClone(minimal), id, meta: { ...minimal.meta, title } })

beforeEach(() => {
    globalThis.localStorage = storage()
    globalThis.sessionStorage = storage()
    setActivePinia(createPinia())
})

describe('dropped packs', () => {
    it('keeps several dropped packs and plays the newest', () => {
        const store = usePackStore()
        store.addCustom(pack('one'))
        store.addCustom(pack('two'))
        expect(store.customs.map(p => p.id)).toEqual(['two', 'one'])
        expect(store.pack.id).toBe('two')
        expect(store.isCustom).toBe(true)
    })

    it('replaces a dropped pack that has the same id', () => {
        const store = usePackStore()
        store.addCustom(pack('one', 'First'))
        store.addCustom(pack('one', 'Edited'))
        expect(store.customs).toHaveLength(1)
        expect(store.pack.meta.title).toBe('Edited')
    })

    it('switches between dropped packs and keeps them for the session', () => {
        const store = usePackStore()
        store.addCustom(pack('one'))
        store.addCustom(pack('two'))
        store.openCustom('one')
        expect(store.pack.id).toBe('one')
        expect(JSON.parse(sessionStorage.getItem('ghost-user:custom-packs')).map(p => p.id)).toEqual(['two', 'one'])
        expect(sessionStorage.getItem('ghost-user:custom-active')).toBe('one')
    })

    it('removing a pack that is not in play leaves the current pack alone', async () => {
        const store = usePackStore()
        store.addCustom(pack('one'))
        store.addCustom(pack('two'))
        await store.removeCustom('one')
        expect(store.customs.map(p => p.id)).toEqual(['two'])
        expect(store.pack.id).toBe('two')
    })
})
