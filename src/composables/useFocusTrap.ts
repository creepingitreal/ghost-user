import { nextTick, onScopeDispose, watch } from 'vue'
import type { Ref } from 'vue'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function useFocusTrap<T extends HTMLElement>(
  active: Readonly<Ref<boolean>>,
  dialog: Readonly<Ref<T | null>>,
  initialFocus: Readonly<Ref<HTMLElement | null>>,
  onEscape: () => void,
) {
  let returnFocus: HTMLElement | null = null

  function focusableElements() {
    return Array.from(dialog.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
      (element) => element.getClientRects().length > 0 && element.getAttribute('aria-hidden') !== 'true',
    )
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onEscape()
      return
    }

    if (event.key !== 'Tab') return

    const focusable = focusableElements()
    if (!focusable.length) {
      event.preventDefault()
      dialog.value?.focus()
      return
    }

    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const current = document.activeElement

    if (event.shiftKey && (current === first || !dialog.value?.contains(current))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (current === last || !dialog.value?.contains(current))) {
      event.preventDefault()
      first.focus()
    }
  }

  watch(active, async (isActive) => {
    if (isActive) {
      returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      if (active.value) (initialFocus.value ?? focusableElements()[0] ?? dialog.value)?.focus()
      return
    }

    document.removeEventListener('keydown', onKeydown)
    const target = returnFocus
    returnFocus = null
    await nextTick()
    if (target?.isConnected) target.focus()
  })

  onScopeDispose(() => document.removeEventListener('keydown', onKeydown))
}
