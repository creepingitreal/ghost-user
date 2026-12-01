<template>
  <span class="clue-text"
    ><template v-for="(part, i) in parts" :key="i"
      ><span v-if="part.ref" class="clue-chip-wrap"
        ><button
          type="button"
          class="clue-chip"
          :class="{ locked: !findClue(part.ref)?.earned, open: openRef === i }"
          :aria-expanded="openRef === i"
          @click.stop="toggle(i)"
        >
          {{ part.ref }}</button
        ><span v-if="openRef === i" class="clue-pop" role="dialog" @click.stop>
          <template v-if="findClue(part.ref)?.earned">
            <span class="clue-pop-head">{{ part.ref }} · {{ findClue(part.ref).source }}</span>
            <span class="clue-pop-body">{{ plain(findClue(part.ref).evidence) }}</span>
          </template>
          <template v-else>
            <span class="clue-pop-head">{{ part.ref }} · not found yet</span>
            <span class="clue-pop-body">Found in {{ findClue(part.ref)?.location ?? 'another task' }}.</span>
          </template>
        </span></span
      ><template v-else>{{ part.text }}</template></template
    ></span
  >
</template>

<script setup>
// Renders pack text, turning [CLUE] references into chips that open the clue's evidence note.
import '../assets/clue-text.css'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { splitClueRefs } from '../packs/clueRefs.js'
import { useEvidence } from '../composables/useEvidence.js'

const props = defineProps({ text: { type: String, default: '' } })

const { findClue } = useEvidence()
const parts = computed(() => splitClueRefs(props.text))
const openRef = ref(null)

const toggle = (i) => {
  openRef.value = openRef.value === i ? null : i
}
const close = () => {
  openRef.value = null
}
const onKey = (e) => {
  if (e.key === 'Escape') close()
}

// Nested references inside a popover are shown as plain words
const plain = (text) => text.replace(/\[([A-Z][A-Z0-9_-]*)\]/g, '$1')

onMounted(() => {
  document.addEventListener('click', close)
  document.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.removeEventListener('click', close)
  document.removeEventListener('keydown', onKey)
})
</script>
