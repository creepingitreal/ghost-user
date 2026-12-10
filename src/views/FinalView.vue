<template>
  <div class="final" :data-stage="stage">
    <canvas
      ref="matrixCanvas"
      class="matrix"
      :class="{ active: stage === 'victory' && !prefersReducedMotion }"
      aria-hidden="true"
    />

    <!-- One transition for all stages so screens fade out before the next fades in -->
    <transition name="stage" mode="out-in" @enter="scrollToVictory">
      <!-- ── TRACK COMPLETE — intermediate screen ── -->
      <div v-if="stage === 'track-complete'" key="track-complete" class="debrief">
        <PageBar :to="caseRoute" />
        <template v-if="completedTrack">
          <div class="db-header">
            <div class="eyebrow">{{ caseTitle }} // {{ completedTrack.title.toUpperCase() }} TRACK COMPLETE</div>
            <h1 class="db-title green">{{ completedTrack.completion.title }}</h1>
            <p class="db-sub">{{ completedTrack.completion.body }}</p>
          </div>

          <ResultSummary
            v-if="trackResult"
            :label="`YOUR RESULTS — ${completedTrack.title.toUpperCase()}`"
            row-header="Task"
            v-bind="trackResult"
          />

          <div class="evidence-block">
            <div class="evidence-label">EVIDENCE COLLECTED — {{ completedTrack.title.toUpperCase() }}</div>
            <EvidenceList :clues="trackClues" />
          </div>

          <div class="cipher">
            <span class="cipher-label">WHAT COMES NEXT</span>
            <template v-if="!nextTrack">
              Every track is complete. The Final Debrief is open — use the evidence to answer the last question.
            </template>
            <template v-else>
              Next up: the {{ nextTrack.title }} track. {{ nextTrack.description }}
              Complete every track to unlock the Final Debrief.
            </template>
          </div>

          <div class="input-section">
            <button
              v-if="!nextTrack"
              class="sub-btn"
              @click="router.push({ name: 'final', params: { pack: route.params.pack } })"
            >
              [ OPEN FINAL DEBRIEF → ]
            </button>
            <button v-else class="sub-btn" @click="goTrack(nextTrack)">
              [ {{ nextTrackStarted ? 'CONTINUE' : 'BEGIN' }} {{ nextTrack.title.toUpperCase() }} TRACK → ]
            </button>
          </div>
        </template>
      </div>

      <!-- ── FINAL DEBRIEF — find the insider ── -->
      <div v-else-if="stage === 'debrief'" key="debrief" class="debrief">
        <PageBar :to="caseRoute" />
        <div class="db-header">
          <div class="eyebrow">{{ caseTitle }} // FINAL DEBRIEF</div>
          <h1 class="db-title">ONE QUESTION REMAINS</h1>
          <p class="db-sub">
            {{ earnedCount }} of {{ clues.length }} evidence markers collected. You've traced the breach from first
            probe to final logout. One question remains.
          </p>
        </div>

        <div class="evidence-block">
          <div class="evidence-label">FULL EVIDENCE TRAIL</div>
          <EvidenceList :clues="clues" />
        </div>

        <div class="cipher">
          <span class="cipher-label">CASE SUMMARY</span>
          <p class="finale-story"><ClueText :text="finale.story" /></p>
          <strong><ClueText :text="finale.prompt" /></strong>
        </div>

        <div class="fin-schema">
          <button type="button" class="fin-schema-toggle" :aria-expanded="showSchema" @click="showSchema = !showSchema">
            {{ showSchema ? '▼ Hide Database Schema' : '▸ Show Database Schema' }}
          </button>
          <SchemaPanel v-if="showSchema" @insert="editorEl?.insert($event)" />
        </div>
        <div class="assist-row">
          <div class="assist-col">
            <button type="button" class="assist-toggle hint-toggle" :aria-expanded="hintOpen" @click="toggleHint">
              {{ hintOpen ? '▼ Hide Hint' : '▸ Show Hint' }}
              <span v-if="hintIndex > 0" class="hint-cnt">({{ hintIndex + 1 }}/{{ finale.hints.length }})</span>
            </button>
            <div v-if="hintOpen" class="assist-panel hint-panel">
              <pre v-if="isCode(currentHint)" class="hint-code"><ClueText :text="currentHint" /></pre>
              <p v-else class="hint-prose"><ClueText :text="currentHint" /></p>
              <div class="assist-actions">
                <button v-if="hintIndex < finale.hints.length - 1" class="assist-link" @click="nextHint">
                  Next hint →
                </button>
                <button v-if="isCode(currentHint)" class="assist-link green" @click="injectQuery(currentHint)">
                  ↑ Insert into editor
                </button>
              </div>
            </div>
          </div>

          <SolutionPanel
            :open="solutionOpen"
            :sql="finale.solution"
            target="case"
            @toggle="toggleSolution"
            @insert="injectQuery"
          />
        </div>

        <!-- SQL editor -->
        <div class="fin-editor">
          <SqlEditor
            ref="editorEl"
            v-model="sqlInput"
            input-class="fin-sql"
            :placeholder="EDITOR_PLACEHOLDER"
            @run="runQuery"
          />
          <div class="fin-editor-footer">
            <div class="fin-editor-footer-left">
              <span class="fin-editor-hint">Ctrl+Enter to run</span>
              <SmartEditorToggle compact />
            </div>
            <button class="sub-btn" :disabled="running || !sqlInput.trim()" @click="runQuery">
              {{ running ? '[ RUNNING… ]' : '[ RUN QUERY ]' }}
            </button>
          </div>
        </div>
        <div v-if="queryError" class="fin-error">⚠ {{ queryError }}</div>
        <div v-if="queryResult !== null" class="fin-results">
          <ResultsTable :results="queryResult" />
        </div>

        <!-- Answer input -->
        <div class="input-section">
          <div class="input-label">YOUR ANSWER</div>
          <div class="input-row">
            <input
              v-model="answer"
              class="sus-input"
              :class="{ shake: shaking }"
              :placeholder="finale.answerPlaceholder || 'enter your answer...'"
              autocomplete="off"
              spellcheck="false"
              @keyup.enter="submit"
            />
            <button class="sub-btn" @click="submit">[ SUBMIT ]</button>
          </div>
          <div v-if="wrongMsg" class="wrong-msg">✗ {{ wrongMsg }}</div>
          <div v-if="resultMissing" class="nudge-msg">
            <p>
              ? That's the right answer, but your query results don't show it. Run a query that produces it, or
              continue.
            </p>
            <div class="nudge-actions">
              <button class="sub-btn" @click="backToEditor">[ RUN A QUERY ]</button>
              <button class="sub-btn" @click="solveCase">[ CONTINUE ]</button>
            </div>
          </div>
        </div>
      </div>

      <!-- ── VICTORY ── -->
      <div v-else key="victory" class="victory">
        <div class="vic-box">
          <div class="vic-eye">{{ finale.victory.eyebrow }}</div>
          <div class="vic-label">{{ finale.victory.title }}</div>
          <div class="vic-name">{{ answer }}</div>
          <div v-if="assisted" class="vic-assisted">⚠ ASSISTED</div>
          <div class="vic-divider" />
          <div class="vic-msg">
            <p class="vic-text">{{ finale.victory.message }}</p>
            <span class="vic-sub">Good work, Analyst.</span>
          </div>
          <div class="vic-stats">
            <div class="vic-stat">
              <span class="vs-n">{{ earnedCount }}</span>
              <span class="vs-l">MARKERS</span>
            </div>
            <div class="vic-stat">
              <span class="vs-n">{{ formatTotalTime(caseResult.summary.time) }}</span>
              <span class="vs-l">TIME</span>
            </div>
            <div class="vic-stat">
              <span class="vs-n">{{ formatTotalCount(caseResult.summary.attempts) }}</span>
              <span class="vs-l">ATTEMPTS</span>
            </div>
          </div>
          <ResultSummary
            label="YOUR RESULTS — WHOLE CASE"
            row-header="Track"
            detail-header="Tasks"
            :rows="caseResult.rows"
            :total="caseResult.total"
            :note="caseResult.note"
            :share-text="caseResult.shareText"
          />
          <BackToHQ />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import '../assets/final-view.css'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProgressStore } from '../stores/progressStore'
import { useSoundStore } from '../stores/soundStore'
import { usePackStore } from '../stores/packStore'
import { DEFAULT_FEEDBACK, resumeTask } from '../packs/packModel'
import { checkAnswer, resultShowsAnswer } from '../packs/answers'
import BackToHQ from '../components/BackToHQ.vue'
import PageBar from '../components/PageBar.vue'
import EvidenceList from '../components/EvidenceList.vue'
import SqlEditor from '../components/SqlEditor.vue'
import SchemaPanel from '../components/SchemaPanel.vue'
import SmartEditorToggle from '../components/SmartEditorToggle.vue'
import SolutionPanel from '../components/SolutionPanel.vue'
import ResultSummary, { type SummaryRow } from '../components/ResultSummary.vue'
import ClueText from '../components/ClueText.vue'
import ResultsTable from '../components/ResultsTable.vue'
import { useEvidence } from '../composables/useEvidence'
import { useDb } from '../composables/useDb'
import { useActiveTimer } from '../composables/useActiveTimer'
import { routeParam } from '../router/params'
import type { ResultSet } from '../engine/types'
import type { Track } from '../packs/types'
import {
  caseShareText,
  caseSummary,
  formatTotalCount,
  formatTotalTime,
  partialNote,
  solveCells,
  totalCells,
  trackShareText,
  trackSummary,
} from '../packs/summary'

const route = useRoute()
const router = useRouter()
const caseRoute = computed(() => ({ name: 'home', params: { pack: route.params.pack } }))
const progressStore = useProgressStore()
const soundStore = useSoundStore()

const packStore = usePackStore()
const finale = computed(() => packStore.finale)
const caseTitle = computed(() => packStore.meta.title.toUpperCase())

// /final/<track> shows that track's completion screen; /final is the debrief
type Stage = 'track-complete' | 'debrief' | 'victory'
const trackParam = computed(() => routeParam(route.params.track))
const stageFor = (mode?: string): Stage => (mode ? 'track-complete' : 'debrief')
const stage = ref<Stage>(stageFor(trackParam.value))
watch(trackParam, (track) => {
  stage.value = stageFor(track)
})

// The debrief is timed (no clock shown) until the case is solved; the time is saved with the result
const finaleTimer = useActiveTimer()
watch(
  [stage, () => progressStore.caseSolved],
  ([s, solved]) => {
    if (s !== 'debrief' || solved) return finaleTimer.stop()
    finaleTimer.begin(progressStore.finaleTimeSpent(), (ms) => progressStore.saveFinaleTimeSpent(ms))
  },
  { immediate: true },
)

const completedTrack = computed(() => (trackParam.value ? packStore.track(trackParam.value) : null))
const trackDone = (t: Track) => t.tasks.every((task) => progressStore.isSolved(t.id, task.id))
const nextTrack = computed(() => packStore.tracks.find((t) => !trackDone(t)) ?? null)
const nextTrackStarted = computed(() => !!nextTrack.value && progressStore.countSolved(nextTrack.value.id) > 0)

function goTrack(track: Track) {
  const resume = resumeTask(track, progressStore.isSolved)
  router.push({ name: 'task', params: { pack: route.params.pack, track: track.id, task: resume.id } })
}

// ── Results summaries ─────────────────────────────────────────────────────────
// Shared results link to the case (or to the picker for a dropped case, which isn't online)
const shareUrl = computed(
  () => `${window.location.origin}${import.meta.env.BASE_URL}${packStore.isCustom ? '' : packStore.pack!.id}`,
)

const trackResult = computed(() => {
  if (!completedTrack.value) return null
  const summary = trackSummary(completedTrack.value, progressStore.tracks[completedTrack.value.id])
  return {
    rows: summary.tasks.map((t): SummaryRow => ({ label: `Task ${t.number}`, cells: solveCells(t.stats) })),
    total: { label: 'Total', cells: totalCells(summary) },
    note: partialNote(summary),
    shareText: trackShareText(packStore.meta.title, summary, shareUrl.value),
  }
})

const caseResult = computed(() => {
  const summary = caseSummary(packStore.tracks, progressStore.tracks, progressStore.finale)
  const rows = summary.tracks.map((t): SummaryRow => ({
    label: t.title,
    detail: `${t.solved}/${t.total}`,
    cells: totalCells(t),
  }))
  if (summary.finale) {
    const cells = solveCells(summary.finale)
    rows.push({
      label: 'Final Debrief',
      detail: '',
      cells: { ...cells, assisted: summary.finale.assisted ? '1' : '0' },
    })
  }
  return {
    summary,
    rows,
    total: { label: 'Total', detail: `${summary.solved}/${summary.total}`, cells: totalCells(summary) },
    note: partialNote(summary),
    shareText: caseShareText(packStore.meta.title, summary, shareUrl.value),
  }
})

// ── Evidence ──────────────────────────────────────────────────────────────────
const { clues, earnedCount } = useEvidence()
const trackClues = computed(() => clues.value.filter((c) => c.mode === trackParam.value))

// ── SQL editor ────────────────────────────────────────────────────────────────
const db = useDb()
const sqlInput = ref('')
const queryResult = ref<ResultSet[] | null>(null)
const queryError = ref<string | null>(null)
const running = ref(false)
const editorEl = ref<InstanceType<typeof SqlEditor> | null>(null)
const EDITOR_PLACEHOLDER = '-- Write your SQL query here...\n-- Ctrl+Enter to run'

async function runQuery() {
  if (!sqlInput.value.trim() || running.value) return
  soundStore.play('runQuery')
  running.value = true
  queryResult.value = null
  queryError.value = null
  resultMissing.value = false
  try {
    queryResult.value = await db.exec(sqlInput.value)
  } catch (e) {
    queryError.value = (e as Error).message
  } finally {
    running.value = false
  }
}

// ── Hints / solution ──────────────────────────────────────────────────────────
const showSchema = ref(false)
const hintOpen = ref(false)
const hintIndex = ref(0)
const solutionOpen = ref(false)
// The solution was shown (hints are counted separately)
const assisted = ref(false)
const hintsUsed = ref(0)
const currentHint = computed(() => finale.value.hints[hintIndex.value] ?? '')
const isCode = (h: string) => h.includes('\n') || /^(SELECT|WITH|DESCRIBE|SHOW)\b/i.test(h.trim())

function injectQuery(query: string) {
  sqlInput.value = query
  hintOpen.value = false
}

function revealHint() {
  hintsUsed.value = Math.max(hintsUsed.value, hintIndex.value + 1)
  soundStore.play('hint')
}
function toggleHint() {
  hintOpen.value = !hintOpen.value
  if (hintOpen.value) revealHint()
}
function nextHint() {
  if (hintIndex.value < finale.value.hints.length - 1) {
    hintIndex.value++
    revealHint()
  }
}
function toggleSolution() {
  solutionOpen.value = !solutionOpen.value
  if (solutionOpen.value) assisted.value = true
}

// ── Answer ────────────────────────────────────────────────────────────────────
const answer = ref('')
const wrongMsg = ref('')
const shaking = ref(false)
const resultMissing = ref(false)
// Continue must only ever apply to the answer that was checked
watch(answer, () => {
  resultMissing.value = false
})

function submit() {
  progressStore.addFinaleAttempt()
  if (checkAnswer(answer.value, finale.value.check)) {
    wrongMsg.value = ''
    // A right answer always lets the learner through; if their query result
    // doesn't show it, nudge them to run one first
    if (resultShowsAnswer(queryResult.value, finale.value.check)) solveCase()
    else resultMissing.value = true
  } else {
    resultMissing.value = false
    wrongMsg.value = finale.value.feedback ?? DEFAULT_FEEDBACK
    shaking.value = true
    soundStore.play('wrong')
    setTimeout(() => {
      shaking.value = false
    }, 600)
  }
}

function solveCase() {
  resultMissing.value = false
  const timeMs = finaleTimer.finish()
  stage.value = 'victory'
  soundStore.play('victory')
  // Replaying a solved case keeps its first result, like a solved task
  if (!progressStore.caseSolved) {
    progressStore.markCaseSolved({
      assisted: assisted.value,
      hintsUsed: hintsUsed.value,
      timeMs,
      attempts: progressStore.finaleAttemptsSoFar(),
    })
  }
}

function scrollToVictory() {
  if (stage.value === 'victory') window.scrollTo(0, 0)
}

function backToEditor() {
  resultMissing.value = false
  editorEl.value?.focus()
}

// ── Matrix rain ───────────────────────────────────────────────────────────────
const matrixCanvas = ref<HTMLCanvasElement | null>(null)
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
const prefersReducedMotion = ref(motionPreference.matches)
let raf = 0

function startMatrix() {
  const c = matrixCanvas.value
  if (!c) return
  c.width = window.innerWidth
  c.height = window.innerHeight
  const ctx = c.getContext('2d')
  if (!ctx) return
  const cols = Math.floor(c.width / 16)
  const drops = Array.from({ length: cols }, () => Math.random() * -80)
  const chars = '01アイウGHOSTUSER░▒▓◆SQL'

  const draw = () => {
    ctx.fillStyle = 'rgba(0,5,0,0.05)'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.font = '14px "Share Tech Mono", monospace'
    for (let i = 0; i < cols; i++) {
      const ch = chars[Math.floor(Math.random() * chars.length)]
      ctx.fillStyle = '#ffffff'
      ctx.fillText(ch, i * 16, drops[i] * 16)
      ctx.fillStyle = '#00ff41'
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 16, (drops[i] - 1) * 16)
      if (drops[i] * 16 > c.height && Math.random() > 0.975) drops[i] = 0
      drops[i] += 0.55
    }
    raf = requestAnimationFrame(draw)
  }
  draw()
}

function syncMatrix() {
  cancelAnimationFrame(raf)
  if (stage.value === 'victory' && !prefersReducedMotion.value) startMatrix()
}

function onMotionPreferenceChange(event: MediaQueryListEvent) {
  prefersReducedMotion.value = event.matches
}

watch([stage, prefersReducedMotion], syncMatrix)
onMounted(() => motionPreference.addEventListener('change', onMotionPreferenceChange))
onUnmounted(() => {
  motionPreference.removeEventListener('change', onMotionPreferenceChange)
  cancelAnimationFrame(raf)
})
</script>
