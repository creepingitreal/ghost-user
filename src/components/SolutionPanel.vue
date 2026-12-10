<template>
  <div class="assist-col">
    <button type="button" class="assist-toggle sol-toggle" :aria-expanded="open" @click="$emit('toggle')">
      {{ open ? '▼ Hide Solution' : '▸ Show Solution' }}
    </button>
    <div v-if="open" class="assist-panel sol-panel">
      <pre class="hint-code sol-code">{{ sql }}</pre>
      <div class="assist-actions">
        <button type="button" class="assist-link green" @click="$emit('insert', sql)">↑ Insert into editor</button>
      </div>
      <p class="sol-warn">⚠ Solution used — {{ target === 'case' ? 'the case' : 'clue' }} will be marked assisted</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import '../assets/assist-panel.css'

defineProps<{ open: boolean; sql: string; target: 'clue' | 'case' }>()
defineEmits<{ toggle: []; insert: [sql: string] }>()
</script>
