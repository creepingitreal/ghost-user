<template>
  <span class="clue-text"
    ><template v-for="(part, i) in parts" :key="i"
      ><span v-if="part.ref" class="clue-chip-wrap"
        ><button
          type="button"
          class="clue-chip"
          :class="{ locked: !part.clue?.earned, open: openRef === i }"
          :aria-label="`Show clue ${part.ref}`"
          :aria-expanded="openRef === i"
          :aria-controls="openRef === i ? `${id}-popover-${i}` : undefined"
          @click.stop="toggle(i, $event)"
        >
          {{ part.ref }}</button
        ><span
          v-if="openRef === i"
          :id="`${id}-popover-${i}`"
          class="clue-pop"
          role="dialog"
          :aria-labelledby="`${id}-popover-title-${i}`"
          @click.stop
        >
          <template v-if="part.clue?.earned">
            <span :id="`${id}-popover-title-${i}`" class="clue-pop-head">{{ part.ref }} · {{ part.clue.source }}</span>
            <span class="clue-pop-body">{{ plain(part.clue.evidence) }}</span>
          </template>
          <template v-else>
            <span :id="`${id}-popover-title-${i}`" class="clue-pop-head">{{ part.ref }} · not found yet</span>
            <span class="clue-pop-body">Found in {{ part.clue?.location ?? 'another task' }}.</span>
          </template>
        </span></span
      ><template v-else>{{ part.text }}</template></template
    ></span
  >
</template>

<script setup lang="ts">
// Renders pack text, turning [CLUE] references into chips that open the clue's evidence note.
import '../assets/clue-text.css'
import { computed, ref, onMounted, onUnmounted, useId } from 'vue'
import { splitClueRefs } from '../packs/clueRefs'
import { useEvidence } from '../composables/useEvidence'

const props = withDefaults(defineProps<{ text?: string }>(), { text: '' })

const { findClue } = useEvidence()
const parts = computed(() =>
  splitClueRefs(props.text).map((part) => ({ ...part, clue: part.ref ? findClue(part.ref) : null })),
)
const id = useId()
const openRef = ref<number | null>(null)
const openTrigger = ref<HTMLButtonElement | null>(null)

const toggle = (i: number, event: MouseEvent) => {
  if (openRef.value === i) {
    close()
    return
  }

  openTrigger.value = event.currentTarget as HTMLButtonElement
  openRef.value = i
}
const close = (restoreFocus = false) => {
  const trigger = openTrigger.value
  openRef.value = null
  openTrigger.value = null
  if (restoreFocus && trigger?.isConnected) trigger.focus()
}
const onDocumentClick = () => close()
const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && openRef.value !== null) {
    e.preventDefault()
    close(true)
  }
}

// Nested references inside a popover are shown as plain words
const plain = (text: string) => text.replace(/\[([A-Z][A-Z0-9_-]*)\]/g, '$1')

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKey)
})
</script>
