<template>
  <div class="home">
    <div class="scanline" />

    <div class="home-inner">
      <!-- Header -->
      <header class="site-header">
        <div class="header-left">
          <span class="ascii">{{ ascii }}</span>
          <div class="logo-eyebrow">{{ ui.header.eyebrow }}</div>
          <nav class="header-links">
            <router-link :to="{ name: 'splash' }" class="change-case">◂ Change case</router-link>
            <router-link :to="{ name: 'about', hash: '#how-to-play' }" class="change-case">? How to play</router-link>
          </nav>
        </div>
        <div class="header-right">
          <span class="status-dot" :class="{ resolved: caseSolved }" />
          <span class="status-text" :class="{ resolved: caseSolved }">
            {{ caseSolved ? ui.status.resolved : ui.status.active }}
          </span>
        </div>
      </header>

      <!-- Incident strip -->
      <div v-if="ui.stats?.length" class="briefing-strip">
        <template v-for="(stat, i) in ui.stats" :key="stat.label">
          <div v-if="i > 0" class="strip-divider" />
          <div class="strip-item">
            <span class="strip-label">{{ stat.label }}</span>
            <span class="strip-value" :class="statClass(stat)">
              {{ caseSolved && stat.resolvedValue ? stat.resolvedValue : stat.value }}
            </span>
          </div>
        </template>
      </div>

      <!-- Incident briefing -->
      <div class="inc-panel">
        <div class="inc-panel-header">
          <h1 class="inc-panel-label">
            {{ caseSolved ? ui.briefing.resolvedTitle : ui.briefing.title }}
          </h1>
        </div>
        <div class="inc-panel-body">
          <p v-for="(para, i) in briefingParagraphs" :key="i" class="inc-text">{{ para }}</p>
        </div>
      </div>

      <!-- Section label -->
      <div class="paths-header-row">
        <span class="paths-header">YOUR INVESTIGATION PATHS</span>
        <SmartEditorToggle compact class="paths-toggle" />
      </div>
      <p class="smart-toggle-note paths-toggle-note">{{ SMART_EDITOR_NOTE }}</p>

      <!-- Track cards: one per track in the pack; colours alternate by position -->
      <div class="tracks">
        <div
          v-for="track in trackCards"
          :key="track.id"
          class="track-card"
          :class="{ complete: track.complete, 'track-adv': track.alt }"
        >
          <div class="track-header">
            <div class="track-header-text">
              <div class="track-tag" :class="{ 'adv-tag': track.alt }">
                TRACK {{ String(track.position + 1).padStart(2, '0') }}
              </div>
              <div class="track-name">{{ track.title }}</div>
              <button class="brief-toggle" :class="{ 'adv-toggle': track.alt }" @click="toggleDesc(track.id)">
                Mission briefing
                <span class="toggle-arrow" :class="{ open: descOpen[track.id] }">▾</span>
              </button>
              <div class="track-desc" :class="{ open: descOpen[track.id] }">{{ track.description }}</div>
            </div>
            <div class="track-badge" :class="[track.alt ? 'adv-badge' : 'basic-badge', { complete: track.complete }]">
              {{ track.complete ? 'COMPLETE' : track.level.toUpperCase() }}
            </div>
          </div>

          <div v-if="track.skills.length" class="track-skills">
            <span v-for="s in track.skills" :key="s" class="skill-tag" :class="{ 'adv-skill': track.alt }">{{
              s
            }}</span>
          </div>

          <div class="track-progress">
            <div class="progress-row">
              <span class="progress-label">{{ track.complete ? 'Investigation complete' : 'Progress' }}</span>
              <span class="progress-count" :class="{ 'adv-count': track.alt, complete: track.complete }"
                >{{ track.solved }}/{{ track.total }}</span
              >
            </div>
            <div class="progress-bar">
              <div
                class="progress-fill"
                :class="{ 'adv-fill': track.alt, complete: track.complete }"
                :style="{ width: (track.solved / track.total) * 100 + '%' }"
              />
            </div>
          </div>

          <!-- Complete state: show reset option -->
          <template v-if="track.complete">
            <div class="complete-msg" :class="{ 'adv-complete-msg': track.alt }">✓ All tasks solved</div>
            <div class="complete-actions">
              <router-link
                :to="{ name: 'task', params: { pack: packStore.pack!.id, track: track.id, task: track.tasks[0].id } }"
                class="track-btn"
                :class="track.alt ? 'adv-btn' : 'basic-btn'"
              >
                REVIEW TRACK&nbsp;<span class="btn-arrow">→</span>
              </router-link>
              <button class="reset-btn" :class="{ 'adv-reset-btn': track.alt }" @click="confirmReset(track.id)">
                ↺ Clear &amp; restart
              </button>
            </div>
          </template>

          <!-- In-progress / not started -->
          <router-link v-else :to="track.startRoute" class="track-btn" :class="track.alt ? 'adv-btn' : 'basic-btn'">
            {{ track.solved === 0 ? 'BEGIN INVESTIGATION' : 'CONTINUE' }}
            <span class="btn-arrow">→</span>
          </router-link>
        </div>
      </div>

      <div class="home-footer">
        <router-link v-if="allComplete" :to="{ name: 'final', params: { pack: packStore.pack!.id } }" class="final-link"
          >▶ Open the Final Debrief</router-link
        >
        <template v-else
          >Complete {{ trackCards.length > 1 ? 'every track' : 'the track' }} to unlock the Final Debrief.</template
        >
      </div>

      <div v-if="hasAnyProgress" class="new-session-row">
        <button class="reset-btn new-session-btn" @click="confirmReset('all')">↺ Start new session</button>
      </div>
    </div>

    <ConfirmModal
      :open="pendingReset !== null"
      :title="pendingReset === 'all' ? 'START NEW SESSION?' : 'RESET PROGRESS?'"
      :detail="resetDetail"
      :confirm-label="pendingReset === 'all' ? 'START OVER' : 'RESET PROGRESS'"
      @confirm="doReset"
      @cancel="pendingReset = null"
    />
  </div>
</template>

<script setup lang="ts">
import '../assets/home-view.css'
import { ref, computed } from 'vue'
import { useProgressStore } from '../stores/progressStore'
import { usePackStore } from '../stores/packStore'
import { resumeTask } from '../packs/packModel'
import ConfirmModal from '../components/ConfirmModal.vue'
import SmartEditorToggle from '../components/SmartEditorToggle.vue'
import { SMART_EDITOR_NOTE } from '../stores/editorStore'
import type { PackStat } from '../packs/types'

const progressStore = useProgressStore()
const packStore = usePackStore()

const ui = computed(() => packStore.ui)

const ascii = [
  '  ____ _               _   _   _               ',
  ' / ___| |__   ___  ___| |_| | | |___  ___ _ __ ',
  "| |  _| '_ \\ / _ \\/ __| __| | | / __|/ _ \\ '__|",
  '| |_| | | | | (_) \\__ \\ |_| |_| \\__ \\  __/ |   ',
  ' \\____|_| |_|\\___/|___/\\__|\\___/|___/\\___|_|   ',
  '',
  'S Q L   F O R E N S I C S   //   M Y S Q L   D I A L E C T',
  '',
].join('\n')

const descOpen = ref<Record<string, boolean>>({})
function toggleDesc(id: string) {
  descOpen.value[id] = !descOpen.value[id]
}

const briefingParagraphs = computed(() => ui.value.briefing.body.split(/\n\s*\n/))

const caseSolved = computed(() => progressStore.isCaseSolved())

function statClass(stat: PackStat) {
  if (caseSolved.value && stat.resolvedValue) return 'resolved-val'
  return stat.tone ?? ''
}

// ── Track cards ───────────────────────────────────────────────────────────────
const trackCards = computed(() =>
  packStore.tracks.map((track) => {
    const solved = track.tasks.filter((t) => progressStore.isSolved(track.id, t.id)).length
    const resume = resumeTask(track, progressStore.isSolved)
    return {
      ...track,
      alt: track.variant === 'secondary',
      solved,
      total: track.tasks.length,
      complete: solved === track.tasks.length,
      startRoute: { name: 'task', params: { pack: packStore.pack!.id, track: track.id, task: resume.id } },
    }
  }),
)

const allComplete = computed(() => trackCards.value.every((t) => t.complete))

// ── Reset ─────────────────────────────────────────────────────────────────────
// pendingReset: null (closed) | track id | 'all'
const pendingReset = ref<string | null>(null)

const hasAnyProgress = computed(() => trackCards.value.some((t) => t.solved > 0) || caseSolved.value)

const resetDetail = computed(() => {
  if (pendingReset.value === 'all') {
    return 'All progress across every track, collected clues and the case status will be cleared.'
  }
  const title = (pendingReset.value && packStore.track(pendingReset.value)?.title) || 'this'
  return `All ${title} track tasks and clues will be cleared and you'll restart from Task 1.`
})

function confirmReset(scope: string) {
  pendingReset.value = scope
}

function doReset() {
  if (pendingReset.value === 'all') {
    progressStore.reset()
  } else {
    // The modal only confirms while a reset is pending
    progressStore.reset(pendingReset.value!)
  }
  pendingReset.value = null
}
</script>
