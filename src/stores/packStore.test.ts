import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePackStore } from './packStore'
import { minimal, minimalPack } from '../packs/fixtures'
import type { Pack } from '../packs/types'
import { MemoryStorage } from '../test-utils/memoryStorage'

const pack = (id: string, title = id): Pack => ({ ...minimalPack(), id, meta: { ...minimal.meta, title } })
const playing = (store: ReturnType<typeof usePackStore>) => store.pack!

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage()
  globalThis.sessionStorage = new MemoryStorage()
  setActivePinia(createPinia())
})

describe('dropped packs', () => {
  it('keeps several dropped packs and plays the newest', () => {
    const store = usePackStore()
    store.addCustom(pack('one'))
    store.addCustom(pack('two'))
    expect(store.customs.map((p) => p.id)).toEqual(['two', 'one'])
    expect(playing(store).id).toBe('two')
    expect(store.isCustom).toBe(true)
  })

  it('replaces a dropped pack that has the same id', () => {
    const store = usePackStore()
    store.addCustom(pack('one', 'First'))
    store.addCustom(pack('one', 'Edited'))
    expect(store.customs).toHaveLength(1)
    expect(playing(store).meta.title).toBe('Edited')
  })

  it('switches between dropped packs and keeps them for the session', () => {
    const store = usePackStore()
    store.addCustom(pack('one'))
    store.addCustom(pack('two'))
    store.openCustom('one')
    expect(playing(store).id).toBe('one')
    expect(JSON.parse(sessionStorage.getItem('ghost-user:custom-packs')!).map((p: Pack) => p.id)).toEqual([
      'two',
      'one',
    ])
    expect(sessionStorage.getItem('ghost-user:custom-active')).toBe('one')
  })

  it('removing a pack that is not in play leaves the current pack alone', async () => {
    const store = usePackStore()
    store.addCustom(pack('one'))
    store.addCustom(pack('two'))
    await store.removeCustom('one')
    expect(store.customs.map((p) => p.id)).toEqual(['two'])
    expect(playing(store).id).toBe('two')
  })
})
