<template>
  <div class="guide">
    <div class="scanline" />

    <header class="guide-top">
      <router-link :to="{ name: 'splash' }" class="guide-back">◂ Back to cases</router-link>
      <span class="guide-eyebrow">// FIELD MANUAL</span>
    </header>

    <!-- ── Guide intro ── -->
    <section class="guide-hero">
      <h1 class="guide-title">{{ title || 'Writing a content pack' }}</h1>
      <p class="guide-lede">
        Build your own SQL investigation from a database and a story. It's plain JSON + SQL, no code.
      </p>
      <ol class="guide-steps">
        <li>
          <span class="step-n">01</span>
          <span class="step-t">Write it</span>
          <span class="step-d"><code>pack.json</code> for the story and tasks, <code>database.sql</code> for the data.</span>
        </li>
        <li>
          <span class="step-n">02</span>
          <span class="step-t">Drop it in</span>
          <span class="step-d">Drop both files on the case picker. The app checks every task and runs every solution.</span>
        </li>
        <li>
          <span class="step-n">03</span>
          <span class="step-t">Play it</span>
          <span class="step-d">Fix anything the checker reports, then open your case.</span>
        </li>
      </ol>
      <div class="guide-links">
        <a v-for="s in SHORTCUTS" :key="s.label" :href="`#${s.id()}`" class="guide-btn" :class="{ secondary: s.secondary }"
           @click.prevent="goToSection(s.id())">[ {{ s.label }} ]</a>
      </div>
    </section>

    <p v-if="error" class="guide-error" role="alert">⚠ Couldn't load the guide: {{ error }}</p>
    <p v-else-if="!html" class="guide-loading">Loading the guide…</p>

    <div v-else class="guide-layout">
      <nav class="guide-toc" aria-label="Contents">
        <div class="toc-label">CONTENTS</div>
        <router-link
            v-for="item in toc"
            :key="item.id"
            :to="{ name: 'guide', hash: `#${item.id}` }"
            class="toc-link"
            :class="{ sub: item.depth === 3, active: item.id === activeId }"
            @click="onTocClick(item.id)"
        >{{ item.text }}</router-link>

        <div class="toc-label toc-group">PACKS</div>
        <router-link
            v-for="set in FILE_SETS"
            :key="set.id"
            :to="{ name: 'guide', hash: `#${set.id}` }"
            class="toc-link"
            :class="{ active: set.id === activeId }"
            @click="onTocClick(set.id)"
        >{{ set.label }}</router-link>
      </nav>

      <article ref="bodyEl" class="guide-body" @click="onBodyClick">
        <!-- Rendered from the README that ships with the site -->
        <div v-html="html" />

        <section v-for="set in FILE_SETS" :key="set.id" class="file-section">
          <h2 :id="set.id">{{ sectionTitle(set) }}<a class="anchor" :href="`#${set.id}`" aria-label="Link to this section">#</a></h2>
          <p>{{ set.intro }}</p>
          <p v-if="files[set.id]?.error" class="guide-error" role="alert">⚠ Couldn't load the files: {{ files[set.id].error }}</p>
          <p v-else-if="!files[set.id]" class="guide-loading">Loading the files…</p>
          <template v-else>
            <button type="button" class="guide-btn download-all" @click="downloadAll(set.id)">
              [ ⬇ DOWNLOAD ALL ({{ files[set.id].pack.id }}.zip) ]
            </button>
            <CodePanel
                :key="set.id + shownFile(set.id).name"
                :filename="shownFile(set.id).name"
                :text="shownFile(set.id).text"
                :language="shownFile(set.id).language"
            >
              <template #label>
                <div class="file-tabs" role="tablist">
                  <button
                      v-for="f in files[set.id].list"
                      :key="f.name"
                      type="button"
                      role="tab"
                      class="file-tab"
                      :class="{ active: f === shownFile(set.id) }"
                      :aria-selected="f === shownFile(set.id)"
                      @click="selected[set.id] = f.name"
                  >{{ f.name }}</button>
                </div>
              </template>
            </CodePanel>
          </template>
        </section>
      </article>
    </div>

    <footer v-if="html" class="guide-foot">
      <span>Ready to try your pack?</span>
      <router-link :to="{ name: 'splash' }" class="guide-btn">[ GO TO THE CASE PICKER ]</router-link>
    </footer>

    <!-- Sticks to the bottom of the window; sits beside the frame when there's room -->
    <div class="to-top-dock">
      <transition name="to-top-fade">
        <button v-if="showTop" type="button" class="to-top" aria-label="Back to top" @click="toTop">▲ TOP</button>
      </transition>
    </div>
  </div>
</template>

<script setup>
import '../assets/guide-view.css'
import { ref, reactive, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { renderGuide } from '../guide/renderGuide.js'
import CodePanel from '../components/CodePanel.vue'
import { downloadText } from '../packs/readFiles.js'

const EXAMPLE_PACK = 'nexus-breach'

const route  = useRoute()
const router = useRouter()
const base = import.meta.env.BASE_URL

const title    = ref('')
const html     = ref('')
const toc      = ref([])
const error    = ref('')
const activeId = ref('')
const bodyEl   = ref(null)
const showTop  = ref(false)

// ── Example and template files (sections at the end of the guide) ─────────────
const FILE_SETS = [
  {
    id: 'example',
    label: 'Example pack',
    dir: () => `${base}packs/${EXAMPLE_PACK}/`,
    intro: 'The complete case that ships with the app. Use it to see how a full investigation fits together, or as a ' +
      'starting point: give it a new "id" and rewrite it.',
  },
  {
    id: 'templates',
    label: 'Templates',
    dir: () => `${base}templates/`,
    intro: 'Every field you need, with placeholder text and a small working database. Download both files, change the ' +
      '"id", replace the story, tasks and tables with your own, then drop both files on the case picker.',
  },
]
const sectionTitle = set => set.id === 'example'
  ? `Example: ${files.example?.pack?.meta?.title ?? 'the built-in case'}`
  : set.label

const files = reactive({})
const selected = reactive({})
const shownFile = id => files[id].list.find(f => f.name === selected[id]) ?? files[id].list[0]

// Shortcut buttons under the title: the guide's first section, then the packs
const SHORTCUTS = [
  { label: 'GUIDE', id: () => toc.value[0]?.id ?? '' },
  { label: 'EXAMPLE', id: () => 'example', secondary: true },
  { label: 'TEMPLATES', id: () => 'templates', secondary: true },
]

async function fetchText(url, label) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${label}: HTTP ${res.status}`)
  return res.text()
}

// A pack's pack.json plus the database file it names
async function packFiles(dir) {
  const packText = await fetchText(`${dir}pack.json`, 'pack.json')
  const pack = JSON.parse(packText)
  const list = [{ name: 'pack.json', text: packText, language: 'json' }]
  if (pack.database?.file) {
    list.push({ name: pack.database.file, text: await fetchText(dir + pack.database.file, pack.database.file), language: 'sql' })
  }
  return { pack, list }
}

async function loadFiles() {
  await Promise.all(FILE_SETS.map(async set => {
    if (files[set.id]) return
    try {
      files[set.id] = await packFiles(set.dir())
    } catch (e) {
      files[set.id] = { error: e.message }
    }
  }))
}

// One .zip holding a folder named after the pack: unzip it and drop the folder on the case picker
async function downloadAll(id) {
  const set = files[id]
  const { createZip } = await import('../guide/zip.js')
  const zip = createZip(set.list.map(f => ({ name: `${set.pack.id}/${f.name}`, text: f.text })))
  downloadText(zip, `${set.pack.id}.zip`, 'application/zip')
}

// ── Guide page ────────────────────────────────────────────────────────────────
async function loadGuide() {
  try {
    const res = await fetch(`${base}packs/README.md`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    // README links to these files open the guide's own pages
    const routes = {
      'templates/pack.json': '/guide#templates',
      'templates/database.sql': '/guide#templates',
      [`packs/${EXAMPLE_PACK}/pack.json`]: '/guide#example',
    }
    const out = renderGuide(await res.text(), { baseUrl: base, routes })
    title.value = out.title
    html.value  = out.html
    toc.value   = out.toc
  } catch (e) {
    error.value = e.message
  }
}

// Show the section named in the URL (or the top), once the page has rendered
async function showLocation() {
  document.title = `${title.value || 'Writing a content pack'} · Ghost User`
  await nextTick()
  const target = route.hash && document.getElementById(decodeURIComponent(route.hash.slice(1)))
  if (target) target.scrollIntoView()
  else window.scrollTo(0, 0)
  updateActive()
}

onMounted(async () => {
  await Promise.all([loadGuide(), loadFiles()])
  showLocation()
})
watch(() => route.fullPath, showLocation)

// ── Scroll: section highlight + back-to-top ───────────────────────────────────
// Highlight the section being read: the last heading scrolled past the top. At the
// bottom of the page short final sections can't reach the top, so prefer the one
// just clicked (if it's on screen), else the last.
let frame = 0
function updateActive() {
  frame = 0
  showTop.value = window.scrollY > 600
  const headings = [...(bodyEl.value?.querySelectorAll('h2[id], h3[id]') ?? [])]
  let current = headings[0]?.id ?? ''
  for (const h of headings) {
    if (h.getBoundingClientRect().top > 120) break
    current = h.id
  }
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
  if (atBottom && headings.length) {
    const clicked = headings.find(h => `#${h.id}` === decodeURIComponent(location.hash))
    const top = clicked?.getBoundingClientRect().top
    const onScreen = clicked && top >= 0 && top < window.innerHeight
    current = onScreen ? clicked.id : headings.at(-1).id
  }
  activeId.value = current
}
const onScroll = () => { if (!frame) frame = requestAnimationFrame(updateActive) }
onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  // Clicking a link to a section that's already on screen doesn't scroll, so react to the hash too
  window.addEventListener('hashchange', onScroll)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('hashchange', onScroll)
  cancelAnimationFrame(frame)
  document.title = 'ghost-user'
})

// Same hash as the URL already has: the router won't navigate, so scroll here
function onTocClick(id) {
  if (route.hash === `#${id}`) document.getElementById(id)?.scrollIntoView()
}

function goToSection(id) {
  if (route.hash === `#${id}`) document.getElementById(id)?.scrollIntoView()
  else router.push({ name: 'guide', hash: `#${id}` })
}

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ── Copy ──────────────────────────────────────────────────────────────────────
async function copy(e, text) {
  const btn = e.currentTarget ?? e.target
  try {
    await navigator.clipboard.writeText(text)
    btn.textContent = 'copied ✓'
  } catch {
    btn.textContent = 'copy failed'
  }
  setTimeout(() => { btn.textContent = 'copy' }, 1500)
}

function onBodyClick(e) {
  const btn = e.target.closest('.copy-btn')
  if (btn) return copy({ currentTarget: btn }, btn.parentElement.querySelector('code')?.textContent ?? '')
  // Links to the guide's own pages navigate in the app
  const link = e.target.closest('a[data-route]')
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault()
    router.push(link.dataset.route)
  }
}
</script>
