import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useEditorStore } from './editorStore'
import { MemoryStorage } from '../test-utils/memoryStorage'

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage()
  setActivePinia(createPinia())
})

describe('editorStore', () => {
  it('uses the smart editor by default', () => {
    expect(useEditorStore().smart).toBe(true)
  })

  it('remembers the plain text box in this browser', () => {
    useEditorStore().setSmart(false)
    setActivePinia(createPinia())
    expect(useEditorStore().smart).toBe(false)

    useEditorStore().setSmart(true)
    setActivePinia(createPinia())
    expect(useEditorStore().smart).toBe(true)
  })
})
