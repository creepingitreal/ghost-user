<template>
  <div class="schema-list">
    <p class="schema-note">
      Click a name to add it to your query at the cursor. <span class="schema-link">→</span> marks a likely join to
      another table.
    </p>
    <p v-if="!tables.length" class="schema-note">Reading the database…</p>
    <div class="schema-tables">
      <section v-for="t in tables" :key="t.name" class="schema-table" :aria-label="`Table ${t.name}`">
        <button type="button" class="schema-table-name" @mousedown.prevent @click="emit('insert', t.name)">
          {{ t.name }}
        </button>
        <ul class="schema-cols">
          <li v-for="c in t.columns" :key="c.name" class="schema-col">
            <button type="button" class="schema-col-name" @mousedown.prevent @click="emit('insert', c.name)">
              {{ c.name }}
            </button>
            <span class="schema-col-type">{{ c.type.toLowerCase() }}</span>
            <span v-if="c.primary" class="schema-key" title="Primary key">PK</span>
            <span v-if="c.references" class="schema-link" :title="`Probably joins to ${c.references}`">
              → {{ c.references }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import '../assets/schema-panel.css'
import { useSchemaTables } from '../composables/useSchema'

const emit = defineEmits<{ insert: [text: string] }>()
const tables = useSchemaTables()
</script>
