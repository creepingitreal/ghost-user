<template>
  <div class="splash" :class="{ leaving }">
    <canvas ref="canvas" class="rain" />
    <div class="scanline" />

    <div class="body" :class="{ 'show': ready }">
      <!-- ASCII logo -->
      <pre class="ascii">{{ ascii }}</pre>

      <div class="picker">
        <div class="picker-label">// SELECT A CASE FILE</div>

        <div class="case-grid">
          <article
              v-for="c in cases" :key="c.key"
              class="case-card"
              :class="{ current: c.current, custom: c.custom }"
          >
            <div class="case-badges">
              <span v-if="c.current" class="case-badge current">CURRENT CASE</span>
              <span v-if="c.custom" class="case-badge custom">{{ c.replaces ? 'CUSTOM VERSION · REPLACES BUILT-IN' : 'CUSTOM · THIS SESSION' }}</span>
              <span class="case-status" :class="c.status.tone">{{ c.status.label }}</span>
            </div>
            <h2 class="case-title">{{ c.title }}</h2>
            <p class="case-teaser">{{ c.teaser ?? c.description }}</p>
            <div class="case-meta">
              <span v-if="c.author">by {{ c.author }}</span>
              <span v-if="c.estimatedMinutes">~{{ c.estimatedMinutes }} min</span>
              <span v-if="c.difficulty">{{ c.difficulty }}</span>
            </div>
            <div v-if="c.tags?.length" class="case-tags">
              <span v-for="t in c.tags" :key="t" class="case-tag">{{ t }}</span>
            </div>
            <div class="case-actions">
              <button class="enter-btn" :disabled="busy" @click="openCase(c)">[ OPEN CASE ]</button>
              <button class="case-link" :disabled="busy" @click="download(c)">⬇ Download as single file</button>
              <button v-if="c.custom" class="case-link" :disabled="busy" @click="packStore.removeCustom(c.id)">✕ Remove this case</button>
            </div>
          </article>
        </div>

        <p v-if="loadError" class="picker-error" role="alert">✗ {{ loadError }}</p>

        <PackDropZone @loaded="onCustomLoaded" />
      </div>

      <div class="footer-tag">SQL FORENSICS MODULE // MYSQL DIALECT</div>
    </div>

    <div class="corner tl" /><div class="corner tr" />
    <div class="corner bl" /><div class="corner br" />
  </div>
</template>

<script setup>
import '../assets/splash-view.css'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePackStore, fetchBuiltinPack, fetchPackSql } from '../stores/packStore.js'
import { useProgressStore, loadProgress } from '../stores/progressStore.js'
import { toBundle } from '../packs/loadPack.js'
import { downloadJson } from '../packs/readFiles.js'
import PackDropZone from '../components/PackDropZone.vue'

const router    = useRouter()
const packStore = usePackStore()
const progressStore = useProgressStore()
const busy      = ref(false)
const loadError = ref('')
const canvas  = ref(null)
const ready   = ref(false)
const leaving = ref(false)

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

let raf
function initRain() {
  const c = canvas.value
  if (!c) return
  c.width = window.innerWidth
  c.height = window.innerHeight
  const ctx = c.getContext('2d')
  const cols = Math.floor(c.width / 18)
  const drops = Array.from({ length: cols }, () => Math.random() * -60)
  const chars = '01アカサGHOST░▒▓◆'

  function draw() {
    ctx.fillStyle = 'rgba(10,10,10,0.16)'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.font = '13px "Share Tech Mono", monospace'
    for (let i = 0; i < cols; i++) {
      const ch = chars[Math.floor(Math.random() * chars.length)]
      const a  = 0.06 + Math.random() * 0.1
      ctx.fillStyle = `rgba(0,255,65,${a})`
      ctx.fillText(ch, i * 18, drops[i] * 18)
      if (drops[i] * 18 > c.height && Math.random() > 0.975) drops[i] = 0
      drops[i] += 0.35
    }
    raf = requestAnimationFrame(draw)
  }
  draw()
}

// ── Case cards: built-in packs, plus a dropped pack for this session ─────────
const cases = computed(() => {
  const active = packStore.pack
  const cards = packStore.index.map(entry => ({
    key: entry.id,
    id: entry.id,
    ...entry,
    custom: false,
    current: !packStore.isCustom && active?.id === entry.id,
  }))
  // If the pack list couldn't be loaded, still offer the built-in pack in play
  if (!packStore.isCustom && active && !cards.some(c => c.id === active.id)) {
    cards.push({ key: active.id, id: active.id, ...active.meta, teaser: active.ui.teaser, custom: false, current: true })
  }
  const customs = packStore.customs.map(custom => ({
    key: `custom:${custom.id}`,
    id: custom.id,
    ...custom.meta,
    teaser: custom.ui.teaser,
    taskCount: custom.tracks.reduce((n, t) => n + t.tasks.length, 0),
    custom: true,
    // Same id as a built-in pack: it replaces that pack while it's in play
    replaces: packStore.index.some(e => e.id === custom.id),
    current: packStore.isCustom && active?.id === custom.id,
  }))
  return [...customs, ...cards].map(c => ({ ...c, status: statusFor(c) }))
})

// Progress summary for a card, from that pack's saved progress
function statusFor(c) {
  // The pack in play reads the live store, so the card updates immediately
  const saved = c.current ? progressStore.$state : loadProgress(c.id)
  const solved = Object.values(saved.tracks ?? {})
    .reduce((n, track) => n + Object.values(track).filter(t => t?.solved).length, 0)
  if (saved.caseSolved) return { label: 'SOLVED ✓', tone: 'solved' }
  if (!solved) return { label: 'NOT STARTED', tone: 'new' }
  if (c.taskCount && solved >= c.taskCount) return { label: 'ALL TASKS DONE · FINAL DEBRIEF OPEN', tone: 'progress' }
  return { label: `IN PROGRESS · ${solved}/${c.taskCount ?? '?'} TASKS`, tone: 'progress' }
}

function enter() {
  if (leaving.value) return
  leaving.value = true
  setTimeout(() => router.push({ name: 'home', params: { pack: packStore.pack.id } }), 400)
}

async function openCase(c) {
  loadError.value = ''
  if (c.custom) {
    if (!c.current) packStore.openCustom(c.id)
    return enter()
  }
  if (!c.current) {
    busy.value = true
    try {
      await packStore.openBuiltin(c.id)
    } catch (e) {
      loadError.value = e.message
      return
    } finally {
      busy.value = false
    }
  }
  enter()
}

async function download(c) {
  loadError.value = ''
  busy.value = true
  try {
    const pack = c.custom ? packStore.customs.find(p => p.id === c.id) : await fetchBuiltinPack(c.id)
    downloadJson(toBundle(pack, await fetchPackSql(pack)), `${c.id}.pack.json`)
  } catch (e) {
    loadError.value = `Download failed: ${e.message}`
  }
  busy.value = false
}

function onCustomLoaded(bundle) {
  packStore.addCustom(bundle)
  enter()
}

onMounted(() => {
  initRain()
  setTimeout(() => { ready.value = true }, 150)
  window.addEventListener('resize', initRain)
})
onUnmounted(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', initRain)
})
</script>
