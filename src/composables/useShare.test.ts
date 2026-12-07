import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { effectScope } from 'vue'
import { useShare, STATUS_MS } from './useShare'

let scope: ReturnType<typeof effectScope>
let sharer: ReturnType<typeof useShare>
const writeText = vi.fn()
const nativeShare = vi.fn()

// A browser with a clipboard; `touch` adds a share sheet and a coarse pointer
function stubBrowser({ touch = false } = {}) {
  vi.stubGlobal('navigator', { clipboard: { writeText }, ...(touch && { share: nativeShare }) })
  vi.stubGlobal('window', { matchMedia: () => ({ matches: touch }) })
}

beforeEach(() => {
  vi.useFakeTimers()
  writeText.mockReset().mockResolvedValue(undefined)
  nativeShare.mockReset().mockResolvedValue(undefined)
  scope = effectScope()
  sharer = scope.run(() => useShare())!
})
afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('useShare', () => {
  it('copies to the clipboard on a desktop, then clears the status', async () => {
    stubBrowser()
    await sharer.share('result')
    expect(writeText).toHaveBeenCalledWith('result')
    expect(sharer.status.value).toBe('copied')
    vi.advanceTimersByTime(STATUS_MS)
    expect(sharer.status.value).toBe('')
  })

  it('opens the share sheet on a touch device', async () => {
    stubBrowser({ touch: true })
    await sharer.share('result')
    expect(nativeShare).toHaveBeenCalledWith({ text: 'result' })
    expect(writeText).not.toHaveBeenCalled()
    expect(sharer.status.value).toBe('shared')
  })

  it('says nothing when the share sheet is closed, and reports other failures', async () => {
    stubBrowser({ touch: true })
    nativeShare.mockRejectedValue(Object.assign(new Error('closed'), { name: 'AbortError' }))
    await sharer.share('result')
    expect(sharer.status.value).toBe('')

    stubBrowser()
    writeText.mockRejectedValue(new Error('denied'))
    await sharer.share('result')
    expect(sharer.status.value).toBe('failed')
  })
})
