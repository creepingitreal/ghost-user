<template>
  <ol class="evidence-list">
    <li
      v-for="c in clues"
      :key="c.source"
      :ref="(el) => (rows[c.word] = el as HTMLElement | null)"
      class="ev-row"
      :class="{ locked: !c.earned, flash: flashing === c.word }"
    >
      <span class="ev-source">{{ c.source }}</span>
      <span class="ev-word">
        {{ c.earned ? c.word : '░░░░░░░' }}
        <span v-if="c.earned && c.needed" class="ev-needed" title="A later question uses this clue"
          >★ Needed later</span
        >
      </span>
      <span class="ev-note">
        <template v-if="c.earned">
          <template v-for="(part, i) in splitClueRefs(c.evidence)" :key="i">
            <button
              v-if="part.ref"
              type="button"
              class="ev-ref"
              :class="{ locked: !isEarned(part.ref) }"
              :title="isEarned(part.ref) ? `Show ${part.ref}` : 'You haven\'t found this clue yet'"
              @click="highlight(part.ref)"
            >
              {{ isEarned(part.ref) ? part.ref : '???' }}
            </button>
            <template v-else>{{ part.text }}</template>
          </template>
        </template>
        <template v-else>Not found yet.</template>
      </span>
    </li>
  </ol>
</template>

<script setup lang="ts">
import '../assets/evidence-list.css'
import { ref } from 'vue'
import { splitClueRefs } from '../packs/clueRefs'
import type { Clue } from '../composables/useEvidence'

const props = defineProps<{ clues: Clue[] }>()

const rows: Record<string, HTMLElement | null> = {}
const flashing = ref<string | null>(null)

const isEarned = (word: string) => props.clues.some((c) => c.word === word && c.earned)

function highlight(word: string) {
  if (!isEarned(word)) return
  rows[word]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  flashing.value = null
  requestAnimationFrame(() => {
    flashing.value = word
  })
  setTimeout(() => {
    if (flashing.value === word) flashing.value = null
  }, 1600)
}
</script>
