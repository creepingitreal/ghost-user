<template>
  <div class="terminal">
    <!-- ── Nav ── -->
    <div class="task-nav">
      <BackToHQ :unsaved="hasUnsavedWork" btn-class="back-link-btn" />
      <div class="task-nav-right">
        <span class="mode-badge" :class="track.variant">
          {{ track.variant === 'primary' ? '▶' : '⚡' }} {{ track.level }}
        </span>
        <span class="task-counter">Task {{ currentIndex + 1 }} / {{ totalTasks }}</span>
        <span class="timer-display" title="Time spent on this track">⏱ {{ trackTime }}</span>
        <button class="btn secondary small" :title="soundStore.muted ? 'Unmute' : 'Mute'" @click="soundStore.toggle()">
          {{ soundStore.muted ? '🔇' : '🔊' }}
        </button>
        <button class="btn secondary small" title="Reset track progress" @click="resetModalOpen = true">🔁</button>
        <button class="btn secondary small" @click="theme.toggle()">
          {{ theme.mode === 'light' ? '🌙' : '☀️' }}
        </button>
      </div>
    </div>

    <!-- ── Progress bar ── -->
    <h1 class="case-heading">{{ packStore.meta.title }}</h1>
    <div class="progress-bar-wrap">
      <!-- nodes first in DOM so bar renders behind via z-index -->
      <div class="progress-nodes" role="group" aria-label="Task progress">
        <div v-for="(t, i) in tasks" :key="t.id" class="progress-node-wrap">
          <button
            type="button"
            class="progress-node"
            :class="{
              done: progressStore.isSolved(mode, t.id),
              active: i === currentIndex,
              locked: i > currentIndex && !progressStore.isSolved(mode, t.id),
            }"
            :disabled="i > currentIndex && !progressStore.isSolved(mode, t.id)"
            :aria-label="`Task ${i + 1}${progressStore.isSolved(mode, t.id) ? ', solved' : ''}${i === currentIndex ? ', current task' : ''}`"
            :aria-current="i === currentIndex ? 'step' : undefined"
            :aria-expanded="progressStore.isSolved(mode, t.id) ? nodeMenu === i : undefined"
            :title="`Task ${i + 1}${progressStore.isSolved(mode, t.id) ? ' ✓' : ''}`"
            @click.stop="onNodeClick(i)"
          >
            <span v-if="progressStore.isSolved(mode, t.id)">✓</span>
            <span v-else>{{ i + 1 }}</span>
          </button>

          <!-- Solved node: view it, or replay the track from here -->
          <div
            v-if="nodeMenu === i"
            :id="`task-menu-${i}`"
            class="node-menu"
            :class="{ 'align-right': i >= tasks.length / 2 }"
            role="group"
            :aria-label="`Task ${i + 1} options`"
            @click.stop
          >
            <div class="node-menu-title">TASK {{ i + 1 }} ✓</div>
            <button class="node-menu-item" type="button" @click="viewTask(i)">▶ View task</button>
            <button class="node-menu-item danger" type="button" @click="askResetFrom(i)">
              ↺ Reset progress to here
            </button>
          </div>
        </div>
      </div>

      <div class="progress-bg">
        <div class="progress-fill" :style="{ width: progressPct + '%' }" :class="{ complete: allSolved }" />
      </div>
    </div>

    <!-- ── Clues strip ── -->
    <div v-if="acquiredClues.length" class="clues-strip">
      <span class="clues-label">CLUES:</span>
      <span v-for="c in acquiredClues" :key="c" class="clue-chip">{{ c }}</span>
      <span v-for="n in totalTasks - acquiredClues.length" :key="'e' + n" class="clue-chip empty">???</span>
    </div>

    <!-- ── Story panel ── -->
    <div class="story-panel" :class="{ collapsed: storyCollapsed }">
      <button
        type="button"
        class="story-header"
        :aria-expanded="!storyCollapsed"
        aria-controls="mission-briefing"
        @click="storyCollapsed = !storyCollapsed"
      >
        <span class="story-icon">{{ storyCollapsed ? '▶' : '▼' }}</span>
        <span class="story-title">Mission Briefing — Task {{ currentIndex + 1 }}</span>
        <span class="story-hint">{{ storyCollapsed ? 'expand' : 'collapse' }}</span>
      </button>
      <transition name="story-slide">
        <div v-show="!storyCollapsed" id="mission-briefing" class="story-body">
          <pre class="story-text"><ClueText :text="task.story" /></pre>
        </div>
      </transition>
    </div>

    <!-- ── Evidence board ── -->
    <div class="schema-row">
      <button class="btn secondary small" @click="showEvidence = !showEvidence">
        {{ showEvidence ? '▼ Hide' : '▶ Show' }} Evidence Board ({{ earnedCount }}/{{ clues.length }})
      </button>
      <transition name="fade">
        <div v-if="showEvidence" class="evidence-panel">
          <EvidenceList :clues="clues" />
        </div>
      </transition>
    </div>

    <!-- ── Schema ── -->
    <div v-if="!taskSolved" class="schema-row">
      <button class="btn secondary small" :aria-expanded="showSchema" @click="showSchema = !showSchema">
        {{ showSchema ? '▼ Hide' : '▶ Show' }} Database Schema
      </button>
      <transition name="fade">
        <SchemaPanel v-if="showSchema" @insert="editorEl?.insert($event)" />
      </transition>
    </div>

    <!-- ── Editor —── -->
    <div v-if="!taskSolved" class="editor-panel">
      <div class="prompt-label">🔍 <ClueText :text="task.prompt" /></div>
      <!-- ── Hint / Solution (hidden once solved) ── -->
      <div class="assist-row">
        <div class="assist-col">
          <button class="assist-toggle hint-toggle" @click="toggleHint">
            {{ hintOpen ? '▼ Hide Hint' : '▸ Show Hint' }}
            <span v-if="hintIndex > 0" class="hint-cnt">({{ hintIndex + 1 }}/{{ task.hints.length }})</span>
          </button>
          <div v-if="hintOpen" class="assist-panel hint-panel">
            <pre v-if="isCode(currentHint)" class="hint-code"><ClueText :text="currentHint" /></pre>
            <p v-else class="hint-prose"><ClueText :text="currentHint" /></p>
            <div class="assist-actions">
              <button v-if="hintIndex < task.hints.length - 1" class="assist-link" @click="nextHint">
                Next hint →
              </button>
              <button v-if="isCode(currentHint)" class="assist-link green" @click="injectQuery(currentHint)">
                ↑ Insert into editor
              </button>
            </div>
          </div>
        </div>

        <div class="assist-col">
          <button class="assist-toggle sol-toggle" @click="toggleSolution">
            {{ solutionOpen ? '▼ Hide Solution' : '▸ Show Solution' }}
          </button>
          <div v-if="solutionOpen" class="assist-panel sol-panel">
            <pre class="hint-code sol-code">{{ task.solution }}</pre>
            <div class="assist-actions">
              <button class="assist-link green" @click="injectQuery(task.solution)">↑ Insert into editor</button>
            </div>
            <p class="sol-warn">⚠ Solution used — clue will be marked assisted</p>
          </div>
        </div>
      </div>

      <div class="editor-wrap" :class="{ focused: editorFocused }">
        <SqlEditor
          ref="editorEl"
          v-model="sqlInput"
          input-class="sql-editor"
          :placeholder="EDITOR_PLACEHOLDER"
          @run="runQuery"
          @focus="editorFocused = $event"
        />
        <div class="editor-footer">
          <div class="editor-footer-left">
            <span class="editor-hint">Ctrl+Enter to run</span>
            <SmartEditorToggle compact />
          </div>
          <div class="editor-actions">
            <button class="btn secondary small" :disabled="!sqlInput" @click="clearEditor">✕ Clear</button>
            <button class="btn" :disabled="running || !sqlInput.trim()" @click="runQuery">
              <span v-if="running" class="spinner">⟳</span>
              {{ running ? 'Running…' : '▶ Run Query' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Results (persisted) ── -->
    <transition name="fade">
      <div v-if="queryResult !== null && !taskSolved" class="result-panel">
        <div class="result-header">
          <span class="result-label">Query Results</span>
          <span class="result-count">{{ resultSummary }}</span>
        </div>
        <ResultsTable :results="queryResult" />
      </div>
    </transition>

    <!-- ── Error ── -->
    <transition name="fade">
      <div v-if="queryError" class="error-panel">
        <span class="error-icon">⚠</span>
        <div class="error-body">
          <strong>Query Error</strong>
          <span>{{ queryError }}</span>
        </div>
      </div>
    </transition>

    <!-- ── Answer — hidden once solved ── -->
    <div v-if="(queryResult !== null || queryError) && !taskSolved" class="answer-panel">
      <label class="answer-label">📋 Based on your results, enter your answer:</label>
      <div class="answer-row">
        <input
          v-model="userAnswer"
          class="answer-input"
          type="text"
          :placeholder="task.answerPlaceholder || 'Type your answer here…'"
          @keyup.enter="submitAnswer"
        />
        <button class="btn success" :disabled="!userAnswer.trim()" @click="submitAnswer">✓ Submit</button>
      </div>
      <p v-if="attemptCount > 1" class="attempt-count">Attempt {{ attemptCount }} — keep digging.</p>
    </div>

    <!-- ── Right answer, but the query result doesn't show it ── -->
    <transition name="feedback-pop">
      <div v-if="resultMissing && !taskSolved" class="feedback-panel nudge">
        <div class="wrong-inner nudge-inner">
          <span class="wrong-icon nudge-icon">?</span>
          <p>
            That's the right answer, but your query results don't show it. Run a query that produces it, or continue.
          </p>
        </div>
        <div class="nudge-actions">
          <button class="btn secondary small" @click="backToEditor">▶ Run a query</button>
          <button class="btn success small" @click="solveTask">Continue →</button>
        </div>
      </div>
    </transition>

    <!-- ── Wrong feedback (inline, not a panel) ── -->
    <transition name="feedback-pop">
      <div v-if="wrongFeedback" class="feedback-panel wrong">
        <div class="wrong-inner">
          <span class="wrong-icon">✗</span>
          <p>{{ wrongFeedback }}</p>
        </div>
      </div>
    </transition>

    <!-- ── Success feedback — PERSISTS, shown when taskSolved ── -->
    <transition name="feedback-pop">
      <div v-if="taskSolved" class="feedback-panel correct">
        <div class="clue-reveal">
          <div class="clue-unlock-label">▮ CLUE FRAGMENT ACQUIRED</div>
          <div class="clue-word-wrap">
            <span class="clue-word" :class="{ assisted: solvedData?.assisted }">
              {{ task.clue }}
            </span>
            <span v-if="solvedData?.assisted" class="assisted-badge">⚠ ASSISTED</span>
          </div>
          <p class="clue-evidence"><ClueText :text="task.evidence" /></p>
          <p v-if="task.needed" class="clue-needed">★ Needed later — a later question uses this clue.</p>
        </div>
        <p class="feedback-msg">{{ task.successMessage }}</p>
        <button class="btn large" @click="nextTask">{{ nextLabel }}</button>
      </div>
    </transition>

    <ConfirmModal
      :open="resetFromIndex !== null"
      title="RESET TO THIS TASK?"
      :detail="resetFromDetail"
      confirm-label="RESET FROM HERE"
      @confirm="confirmResetFrom"
      @cancel="resetFromIndex = null"
    />

    <ConfirmModal
      :open="resetModalOpen"
      :detail="`All ${track.title} track tasks, clues and timer will be cleared and you'll restart from Task 1.`"
      @confirm="resetProgress"
      @cancel="resetModalOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import '../assets/task-view.css'
import ResultsTable from '../components/ResultsTable.vue'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useDb } from '../composables/useDb'
import { useRouter, useRoute } from 'vue-router'
import { useProgressStore } from '../stores/progressStore'
import { useSoundStore } from '../stores/soundStore'
import { useTimerStore, formatTime } from '../stores/timerStore'
import { usePackStore } from '../stores/packStore'
import { useThemeStore } from '../stores/themeStore'
import BackToHQ from '../components/BackToHQ.vue'
import ConfirmModal from '../components/ConfirmModal.vue'
import ClueText from '../components/ClueText.vue'
import EvidenceList from '../components/EvidenceList.vue'
import SqlEditor from '../components/SqlEditor.vue'
import SchemaPanel from '../components/SchemaPanel.vue'
import SmartEditorToggle from '../components/SmartEditorToggle.vue'
import { useEvidence } from '../composables/useEvidence'
import { useActiveTimer } from '../composables/useActiveTimer'
import { resultShowsAnswer } from '../packs/answers'
import { routeParam } from '../router/params'
import type { ResultSet } from '../engine/types'

const db = useDb()
const router = useRouter()
const route = useRoute()
const progressStore = useProgressStore()
const soundStore = useSoundStore()
const timerStore = useTimerStore()
const theme = useThemeStore()

const packStore = usePackStore()
// The route guard only opens this page for a real track and task (router/index.ts)
const mode = computed(() => routeParam(route.params.track) ?? '')
const track = computed(() => packStore.track(mode.value)!)
const tasks = computed(() => track.value?.tasks ?? [])
const totalTasks = computed(() => tasks.value.length)

const currentIndex = computed(() => {
  const idx = tasks.value.findIndex((t) => t.id === routeParam(route.params.task))
  return idx >= 0 ? idx : 0
})
const task = computed(() => tasks.value[currentIndex.value])
const isLastTask = computed(() => currentIndex.value === tasks.value.length - 1)
// Fill up to the next task to solve (every node once all are solved). Nodes are spread
// edge to edge, so node i sits at i / (n - 1) of the bar.
const solvedCount = computed(() => tasks.value.filter((t) => progressStore.isSolved(mode.value, t.id)).length)
const allSolved = computed(() => totalTasks.value > 0 && solvedCount.value === totalTasks.value)
const progressPct = computed(() =>
  totalTasks.value <= 1
    ? allSolved.value
      ? 100
      : 0
    : (Math.min(solvedCount.value, totalTasks.value - 1) / (totalTasks.value - 1)) * 100,
)

// ── Solved state — always read from store (survives navigation) ───────────────
const taskSolved = computed(() => progressStore.isSolved(mode.value, task.value?.id))
const solvedData = computed(() => progressStore.getSolvedData(mode.value, task.value?.id))

// ── Timer: active time on unsolved tasks; the header shows the track's total ──
const taskTimer = useActiveTimer()
const trackTime = computed(() =>
  formatTime(progressStore.trackTime(mode.value) + (taskTimer.timing.value ? timerStore.elapsedMs : 0)),
)
// Time the task on screen while it's unsolved; a solved task's time stays as saved
watch(
  [mode, () => task.value?.id, taskSolved],
  ([m, id, solved]) => {
    if (!id || solved) return taskTimer.stop()
    taskTimer.begin(progressStore.timeSpent(m, id), (ms) => progressStore.saveTimeSpent(m, id, ms))
  },
  { immediate: true },
)

const acquiredClues = computed(() =>
  tasks.value.filter((t) => progressStore.isSolved(mode.value, t.id)).map((t) => t.clue),
)

// ── Local editor state ────────────────────────────────────────────────────────
const sqlInput = ref('')
const userAnswer = ref('')
// Typed work on an unsolved task is lost on leaving; solved tasks are already saved
const hasUnsavedWork = computed(() => !taskSolved.value && !!(sqlInput.value.trim() || userAnswer.value.trim()))
const queryResult = ref<ResultSet[] | null>(null)
const queryError = ref<string | null>(null)
const wrongFeedback = ref('')
const running = ref(false)
const editorFocused = ref(false)
const showSchema = ref(false)
const storyCollapsed = ref(false)
// Answers submitted on this task so far, kept across visits until it's solved
const attemptCount = computed(() => progressStore.attemptsSoFar(mode.value, task.value?.id))
// The solution was shown (hints are counted separately)
const wasAssisted = ref(false)
const resultMissing = ref(false)
const editorEl = ref<InstanceType<typeof SqlEditor> | null>(null)
const EDITOR_PLACEHOLDER = '-- Write your SQL query here...\n-- Ctrl+Enter to run'

// Hints
const hintOpen = ref(false)
const hintIndex = ref(0)
// How many hints have been revealed on this visit, saved with the solve
const hintsUsed = ref(0)
const currentHint = computed(() => task.value.hints?.[hintIndex.value] ?? '')

// Solution
const solutionOpen = ref(false)

const resetModalOpen = ref(false)
const showEvidence = ref(false)
const { clues, earnedCount } = useEvidence()
// "13 rows" for one statement; each set shows its own count when there are several
const resultSummary = computed(() => {
  const sets = queryResult.value ?? []
  if (sets.length > 1) return `${sets.length} result sets`
  const n = sets[0]?.values?.length ?? 0
  return `${n} row${n === 1 ? '' : 's'}`
})

function isCode(h: string) {
  return h.includes('\n') || /^(SELECT|WITH|DESCRIBE|SHOW)\b/i.test(h.trim())
}

// ── Actions ───────────────────────────────────────────────────────────────────
function injectQuery(q: string) {
  sqlInput.value = q
  hintOpen.value = false
}

function clearEditor() {
  sqlInput.value = ''
  queryResult.value = null
  queryError.value = null
  wrongFeedback.value = ''
  resultMissing.value = false
}

async function runQuery() {
  if (!sqlInput.value.trim() || running.value) return
  soundStore.play('runQuery')
  running.value = true
  queryResult.value = null
  queryError.value = null
  wrongFeedback.value = ''
  resultMissing.value = false
  try {
    queryResult.value = await db.exec(sqlInput.value)
  } catch (e) {
    queryError.value = (e as Error).message
  } finally {
    running.value = false
  }
}

function submitAnswer() {
  queryError.value = null
  if (!userAnswer.value.trim()) return
  progressStore.addAttempt(mode.value, task.value.id)
  const validation = task.value.validate(userAnswer.value)
  if (validation === true) {
    wrongFeedback.value = ''
    // A right answer always lets the learner through; if their query result
    // doesn't show it, nudge them to run one first
    if (resultShowsAnswer(queryResult.value, task.value.check)) solveTask()
    else resultMissing.value = true
  } else {
    resultMissing.value = false
    soundStore.play('wrong')
    wrongFeedback.value = typeof validation === 'string' ? validation : 'Incorrect. Re-examine your query results.'
  }
}

function solveTask() {
  resultMissing.value = false
  soundStore.play('correct')
  progressStore.markSolved(mode.value, task.value.id, {
    clue: task.value.clue,
    assisted: wasAssisted.value,
    hintsUsed: hintsUsed.value,
    solvedAt: new Date().toISOString(),
    timeMs: taskTimer.finish(),
    attempts: attemptCount.value,
  })
  storyCollapsed.value = true
}

function backToEditor() {
  resultMissing.value = false
  editorEl.value?.focus()
}

// After the last task, show that track's completion screen; it points to the
// next unfinished track or, once every track is done, the Final Debrief.
const nextLabel = computed(() =>
  isLastTask.value ? `▶ ${track.value.title} complete →` : '▶ Continue Investigation →',
)

function nextTask() {
  soundStore.play('navigate')
  if (isLastTask.value) {
    router.push({ name: 'final', params: { pack: route.params.pack, track: mode.value } })
  } else {
    const next = tasks.value[currentIndex.value + 1]
    goToTask(next.id)
  }
}

// ── Progress-bar node menu ────────────────────────────────────────────────────
const nodeMenu = ref<number | null>(null) // index of the node whose menu is open
const resetFromIndex = ref<number | null>(null) // index awaiting reset confirmation

function onNodeClick(i: number) {
  if (progressStore.isSolved(mode.value, tasks.value[i].id)) {
    nodeMenu.value = nodeMenu.value === i ? null : i
  } else {
    navigateTo(i)
  }
}

function viewTask(i: number) {
  nodeMenu.value = null
  navigateTo(i)
}

function askResetFrom(i: number) {
  nodeMenu.value = null
  resetFromIndex.value = i
}

const resetFromDetail = computed(() => {
  if (resetFromIndex.value === null) return ''
  const from = resetFromIndex.value + 1
  const total = totalTasks.value
  const range = from === total ? `Task ${from}` : `Tasks ${from}–${total}`
  const caseNote = progressStore.isCaseSolved() ? ' The case will be re-opened.' : ''
  return `${range} of the ${track.value.title} track will be cleared, along with their clues, and you'll replay from Task ${from}.${caseNote}`
})

function confirmResetFrom() {
  const fromIndex = resetFromIndex.value
  if (fromIndex === null) return
  const target = tasks.value[fromIndex]
  resetFromIndex.value = null
  const cleared = tasks.value.slice(fromIndex).map((t) => t.id)
  // Clearing a task also clears the time being counted on it
  if (cleared.includes(task.value.id)) taskTimer.restart()
  progressStore.resetTasks(mode.value, cleared)
  if (target.id === task.value.id) resetLocalState()
  else goToTask(target.id)
}

const closeNodeMenu = () => {
  nodeMenu.value = null
}
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') closeNodeMenu()
}
onMounted(() => {
  document.addEventListener('click', closeNodeMenu)
  document.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  document.removeEventListener('click', closeNodeMenu)
  document.removeEventListener('keydown', onKeydown)
})

function goToTask(taskId: string) {
  router.push({ name: 'task', params: { pack: route.params.pack, track: mode.value, task: taskId } })
}

function navigateTo(index: number) {
  const target = tasks.value[index]
  if (progressStore.isSolved(mode.value, target.id) || index <= currentIndex.value) {
    goToTask(target.id)
  }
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
  if (hintIndex.value < (task.value.hints?.length ?? 0) - 1) {
    hintIndex.value++
    revealHint()
  }
}

function toggleSolution() {
  solutionOpen.value = !solutionOpen.value
  if (solutionOpen.value) wasAssisted.value = true
}

// ── Reset LOCAL state when task changes (store state persists) ────────────────
function resetLocalState() {
  sqlInput.value = ''
  userAnswer.value = ''
  queryResult.value = null
  queryError.value = null
  wrongFeedback.value = ''
  resultMissing.value = false
  wasAssisted.value = false
  hintOpen.value = false
  hintIndex.value = 0
  hintsUsed.value = 0
  solutionOpen.value = false
  storyCollapsed.value = taskSolved.value // collapse if already solved
  showSchema.value = false
  nodeMenu.value = null
}

watch(() => route.params.task, resetLocalState)
// Continue must only ever apply to the answer that was checked
watch(userAnswer, () => {
  resultMissing.value = false
})

onMounted(() => {
  storyCollapsed.value = taskSolved.value
})

function resetProgress() {
  resetModalOpen.value = false
  taskTimer.restart()
  progressStore.reset(mode.value)
  clearEditor()

  router.replace({ name: 'task', params: { pack: route.params.pack, track: mode.value, task: tasks.value[0].id } })
}
</script>
