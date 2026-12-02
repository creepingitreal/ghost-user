<template>
  <div id="output">
    <template v-if="!results || results.length === 0"> No results. </template>
    <!-- One table per statement; captions only when there's more than one -->
    <template v-else>
      <section v-for="(set, s) in results" :key="s" class="result-set">
        <div v-if="results.length > 1" class="result-set-caption">
          <span class="result-set-label"
            >RESULT {{ s + 1 }} OF {{ results.length
            }}<template v-if="set.sql">
              · <code>{{ summarise(set.sql) }}</code></template
            ></span
          >
          <span class="result-set-count">{{ rowCount(set) }}</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th v-for="(c, j) in set.columns" :key="j">{{ c }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in set.values" :key="i">
              <td v-for="(cell, j) in row" :key="j">{{ cell === null ? 'NULL' : cell }}</td>
            </tr>
            <tr v-if="!set.values.length" class="empty-set">
              <td :colspan="set.columns.length">Empty set: the query ran, but no rows matched.</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import '../assets/results-table.css'
import type { ResultSet } from '../engine/types'

withDefaults(defineProps<{ results?: ResultSet[] }>(), { results: () => [] })

const rowCount = (set: ResultSet) => `${set.values.length} row${set.values.length === 1 ? '' : 's'}`
// One line of the statement, so long queries don't swamp the caption
const summarise = (sql: string) => {
  const line = sql.replace(/\s+/g, ' ').trim()
  return line.length > 60 ? `${line.slice(0, 57)}…` : line
}
</script>
