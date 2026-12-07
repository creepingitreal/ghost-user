import { ref, onScopeDispose } from 'vue'

export type ShareStatus = '' | 'copied' | 'shared' | 'failed'

/** How long "Copied ✓" (or the failure message) stays before the button resets. */
export const STATUS_MS = 2500

/**
 * Share a result as text: the share sheet on touch devices that have one, the
 * clipboard everywhere else. `status` says what happened, then clears.
 */
export function useShare() {
  const status = ref<ShareStatus>('')
  let timer: ReturnType<typeof setTimeout> | undefined

  function show(next: ShareStatus) {
    status.value = next
    clearTimeout(timer)
    timer = setTimeout(() => (status.value = ''), STATUS_MS)
  }

  async function share(text: string) {
    const useSheet = typeof navigator.share === 'function' && window.matchMedia?.('(pointer: coarse)').matches
    try {
      if (useSheet) {
        await navigator.share({ text })
        show('shared')
      } else {
        await navigator.clipboard.writeText(text)
        show('copied')
      }
    } catch (e) {
      // Closing the share sheet isn't a failure
      if ((e as Error)?.name !== 'AbortError') show('failed')
    }
  }

  onScopeDispose(() => clearTimeout(timer))
  return { status, share }
}
