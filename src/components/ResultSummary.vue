<template>
  <section class="summary" :aria-label="label">
    <div class="summary-label">{{ label }}</div>
    <div class="summary-scroll">
      <table class="summary-table">
        <thead>
          <tr>
            <th scope="col">{{ rowHeader }}</th>
            <th v-if="detailHeader" scope="col">{{ detailHeader }}</th>
            <th scope="col">Time</th>
            <th scope="col">Attempts</th>
            <th scope="col">Hints</th>
            <th scope="col">Assisted</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label">
            <th scope="row">{{ row.label }}</th>
            <td v-if="detailHeader">{{ row.detail }}</td>
            <td>{{ row.cells.time }}</td>
            <td>{{ row.cells.attempts }}</td>
            <td>{{ row.cells.hints }}</td>
            <td>{{ row.cells.assisted }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td v-if="detailHeader">{{ total.detail }}</td>
            <td>{{ total.cells.time }}</td>
            <td>{{ total.cells.attempts }}</td>
            <td>{{ total.cells.hints }}</td>
            <td>{{ total.cells.assisted }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    <p v-if="note" class="summary-note">{{ note }}</p>
    <div class="summary-actions">
      <button class="sub-btn share-btn" :class="status" @click="share(shareText)">{{ BUTTON[status] }}</button>
      <span class="summary-hint">Totals only: no answers or clues.</span>
    </div>
    <span class="visually-hidden" aria-live="polite">{{ status && BUTTON[status] }}</span>
  </section>
</template>

<script setup lang="ts">
import '../assets/result-summary.css'
import { useShare, type ShareStatus } from '../composables/useShare'

export interface SummaryRow {
  label: string
  detail?: string
  cells: { time: string; attempts: string; hints: string; assisted: string }
}

defineProps<{
  label: string
  rowHeader: string
  detailHeader?: string
  rows: SummaryRow[]
  total: SummaryRow
  note?: string
  shareText: string
}>()

const BUTTON: Record<ShareStatus, string> = {
  '': '[ SHARE RESULT ]',
  copied: 'Copied to clipboard ✓',
  shared: 'Shared ✓',
  failed: "Couldn't copy. Try again",
}

const { status, share } = useShare()
</script>
