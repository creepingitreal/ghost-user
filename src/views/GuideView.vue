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
          <span class="step-d"
            ><code>pack.json</code> for the story and tasks, <code>database.sql</code> for the data.</span
          >
        </li>
        <li>
          <span class="step-n">02</span>
          <span class="step-t">Drop it in</span>
          <span class="step-d"
            >Drop both files on the case picker. The app checks every task and runs every solution.</span
          >
        </li>
        <li>
          <span class="step-n">03</span>
          <span class="step-t">Play it</span>
          <span class="step-d">Fix anything the checker reports, then open your case.</span>
        </li>
      </ol>
      <div class="guide-links">
        <router-link
          v-for="s in SHORTCUTS"
          :key="s.label"
          :to="s.to"
          class="guide-btn"
          :class="{ secondary: group !== s.group }"
          @click="onShortcut(s)"
          >[ {{ s.label }} ]</router-link
        >
      </div>
    </section>

    <p v-if="error" class="guide-error" role="alert">⚠ Couldn't load the guide: {{ error }}</p>
    <p v-else-if="!html" class="guide-loading">Loading the guide…</p>

    <div v-else ref="layoutEl" class="guide-layout">
      <!-- Side menu for the section picked with the buttons above -->
      <nav class="guide-toc" :aria-label="MENU_LABELS[group]">
        <div class="toc-label">{{ MENU_LABELS[group] }}</div>

        <template v-if="group === 'guide'">
          <router-link
            v-for="item in toc"
            :key="item.id"
            :to="{ name: 'guide', hash: `#${item.id}` }"
            class="toc-link"
            :class="{ sub: item.depth === 3, active: item.id === activeId }"
            @click="onTocClick(item.id)"
            >{{ item.text }}</router-link
          >
        </template>

        <template v-else-if="group === 'tips'">
          <router-link
            v-for="tip in tips.sections"
            :key="tip.id"
            :to="{ name: 'guide-tips', params: { tip: tip.id } }"
            class="toc-link"
            :class="{ active: tip === currentTip }"
            >{{ tip.title }}</router-link
          >
        </template>

        <template v-else>
          <template v-for="set in FILE_SETS" :key="set.id">
            <!-- Example packs are listed by name under a parent entry -->
            <template v-if="set.id === 'example'">
              <!-- Highlighted while the intro is in view; each pack once its heading reaches the top -->
              <router-link
                :to="{ name: set.route }"
                class="toc-link"
                :class="{ active: view === set.id && !activePack }"
                @click="onExampleClick('')"
                >{{ set.label }}</router-link
              >
              <router-link
                v-for="src in set.sources"
                :key="src.key"
                :to="{ name: set.route, hash: `#${src.key}` }"
                class="toc-link sub"
                :class="{ active: view === set.id && activePack === src.key }"
                @click="onExampleClick(`#${src.key}`)"
                >{{ sourceTitle(src) }}</router-link
              >
            </template>
            <router-link v-else :to="{ name: set.route }" class="toc-link" :class="{ active: view === set.id }">{{
              set.label
            }}</router-link>
          </template>
        </template>
      </nav>

      <!-- The guide itself: rendered from the README that ships with the site -->
      <!-- eslint-disable-next-line vue/no-v-html -- HTML built by renderGuide.js from bundled files, text escaped -->
      <article v-if="view === 'guide'" ref="bodyEl" class="guide-body" @click="onBodyClick" v-html="html" />

      <!-- One tip on its own -->
      <article v-else-if="view === 'tips'" class="guide-body" @click="onBodyClick">
        <p v-if="tips.error" class="guide-error" role="alert">⚠ Couldn't load the tips: {{ tips.error }}</p>
        <p v-else-if="!currentTip" class="guide-loading">Loading the tips…</p>
        <template v-else>
          <div class="body-kicker">TIPS · {{ tipIndex + 1 }} / {{ tips.sections.length }}</div>
          <!-- eslint-disable-next-line vue/no-v-html -- HTML built by renderGuide.js from bundled files, text escaped -->
          <div v-html="currentTip.html" />
          <nav class="tip-nav" aria-label="More tips">
            <router-link v-if="prevTip" :to="{ name: 'guide-tips', params: { tip: prevTip.id } }" class="tip-link">
              ◂ {{ prevTip.title }}
            </router-link>
            <router-link v-if="nextTip" :to="{ name: 'guide-tips', params: { tip: nextTip.id } }" class="tip-link next">
              {{ nextTip.title }} ▸
            </router-link>
          </nav>
        </template>
      </article>

      <!-- One pack's files on their own -->
      <article v-else class="guide-body">
        <section v-for="set in FILE_SETS.filter((s) => s.id === view)" :key="set.id" class="file-section">
          <div class="body-kicker">CREATING A PACK</div>
          <!-- Example packs: what they're for, above the pack itself -->
          <template v-if="set.blurb">
            <h2>{{ set.label }}</h2>
            <p>{{ set.blurb }}</p>
          </template>
          <div v-for="src in set.sources" :key="src.key" class="file-source">
            <component :is="set.blurb ? 'h3' : 'h2'" :id="src.key">{{ sourceTitle(src) }}</component>
            <p>{{ src.intro }}</p>
            <p v-if="files[src.key]?.error" class="guide-error" role="alert">
              ⚠ Couldn't load the files: {{ files[src.key].error }}
            </p>
            <p v-else-if="!files[src.key]" class="guide-loading">Loading the files…</p>
            <template v-else>
              <button type="button" class="guide-btn download-all" @click="downloadAll(src.key)">
                [ ⬇ DOWNLOAD ALL ({{ loaded(src.key).pack.id }}.zip) ]
              </button>
              <CodePanel
                :key="src.key + shownFile(src.key).name"
                :filename="shownFile(src.key).name"
                :text="shownFile(src.key).text"
                :language="shownFile(src.key).language"
              >
                <template #label>
                  <div class="file-tabs" role="tablist">
                    <button
                      v-for="f in loaded(src.key).list"
                      :key="f.name"
                      type="button"
                      role="tab"
                      class="file-tab"
                      :class="{ active: f === shownFile(src.key) }"
                      :aria-selected="f === shownFile(src.key)"
                      @click="selected[src.key] = f.name"
                    >
                      {{ f.name }}
                    </button>
                  </div>
                </template>
              </CodePanel>
            </template>
          </div>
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

<script setup lang="ts">
import '../assets/guide-view.css'
import { ref, reactive, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { renderGuide, renderSections, type TocEntry } from '../guide/renderGuide'
import { routeParam } from '../router/params'
import type { Pack } from '../packs/types'
import CodePanel from '../components/CodePanel.vue'
import { downloadText } from '../packs/readFiles'

interface FileEntry {
  name: string
  text: string
  language: 'json' | 'sql'
}
type FileSet =
  { pack: Pack; list: FileEntry[]; error?: undefined } | { error: string; pack?: undefined; list?: undefined }
interface FileSource {
  key: string
  title?: string
  intro: string
  dir: () => string
}
type View = 'guide' | 'tips' | 'example' | 'templates'
type Group = 'guide' | 'tips' | 'packs'

// Built-in packs shown on the guide's example page, in menu order
const EXAMPLE_PACKS = [
  {
    key: 'nexus-breach',
    intro:
      'A data-breach investigation in two tracks (5 basic and 10 advanced tasks) with a finale that unmasks an ' +
      'insider.',
  },
  {
    key: 'double-charge',
    intro:
      'A customer-support investigation in two tracks of 4 tasks: the tickets, then the payments. It shows clue ' +
      'references, a derived answer checked with "resultContains", and a rounded average checked with "tolerance".',
  },
]

const route = useRoute()
const router = useRouter()
const base = import.meta.env.BASE_URL

const title = ref('')
const html = ref('')
const toc = ref<TocEntry[]>([])
const error = ref('')
const activeId = ref('')
const bodyEl = ref<HTMLElement | null>(null)
const showTop = ref(false)
const activePack = ref('') // example page: the last pack whose heading has reached the top
const layoutEl = ref<HTMLElement | null>(null)

// What the body shows: the guide, one tip, or one pack's files
const VIEWS: Record<string, View> = {
  guide: 'guide',
  'guide-tips': 'tips',
  'guide-example': 'example',
  'guide-templates': 'templates',
}
const view = computed((): View => VIEWS[String(route.name)] ?? 'guide')
// The button / side menu a view belongs to
const group = computed((): Group => (view.value === 'example' || view.value === 'templates' ? 'packs' : view.value))
const MENU_LABELS: Record<Group, string> = { guide: 'CONTENTS', tips: 'TIPS', packs: 'PACKS' }

// ── Tips (public/packs/TIPS.md, one page per section) ─────────────────────────
const tips = reactive({ title: '', sections: [] as { id: string; title: string; html: string }[], error: '' })
const tipIndex = computed(() =>
  Math.max(
    0,
    tips.sections.findIndex((t) => t.id === routeParam(route.params.tip)),
  ),
)
const currentTip = computed(() => tips.sections[tipIndex.value])
const prevTip = computed(() => tips.sections[tipIndex.value - 1])
const nextTip = computed(() => tips.sections[tipIndex.value + 1])

// ── Example and template files ────────────────────────────────────────────────
// Example first: the PACKS button opens the first item in its menu
const FILE_SETS: { id: string; route: string; label: string; sources: FileSource[]; blurb?: string }[] = [
  {
    id: 'example',
    route: 'guide-example',
    label: 'Example packs',
    sources: EXAMPLE_PACKS.map((p) => ({ ...p, dir: () => `${base}packs/${p.key}/` })),
    blurb:
      'Complete, playable cases that ship with the app. Read one alongside the guide to see how the pieces fit ' +
      'together: a story that unfolds task by task, clues that later questions depend on, hints that build up, and a ' +
      'database with the trail (and a few red herrings) planted on purpose. Open them on the case picker to play. ' +
      'Use one as a reference, or as a starting point: give it a new "id" and rewrite it.',
  },
  {
    id: 'templates',
    route: 'guide-templates',
    label: 'Templates',
    sources: [
      {
        key: 'templates',
        title: 'Templates',
        dir: () => `${base}templates/`,
        intro:
          'Every field you need, with placeholder text and a small working database. Download both files, change ' +
          'the "id", replace the story, tasks and tables with your own, then drop both files on the case picker.',
      },
    ],
  },
]
const SOURCES = FILE_SETS.flatMap((set) => set.sources)
const sourceTitle = (src: FileSource) => src.title ?? files[src.key]?.pack?.meta?.title ?? src.key

const files = reactive<Record<string, FileSet>>({})
const selected = reactive<Record<string, string>>({})
// Only shown once the source's files have loaded
const loaded = (id: string) => files[id] as Extract<FileSet, { pack: Pack }>
const shownFile = (id: string) => loaded(id).list.find((f) => f.name === selected[id]) ?? loaded(id).list[0]

// Buttons under the title: each picks a section and its side menu; the current one is highlighted
const SHORTCUTS: { label: string; group: Group; to: { name: string } }[] = [
  { label: 'GUIDE', group: 'guide', to: { name: 'guide' } },
  { label: 'TIPS', group: 'tips', to: { name: 'guide-tips' } },
  { label: 'PACKS', group: 'packs', to: { name: FILE_SETS[0].route } },
]

async function fetchText(url: string, label: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${label}: HTTP ${res.status}`)
  return res.text()
}

// A pack's pack.json plus the database file it names
async function packFiles(dir: string): Promise<FileSet> {
  const packText = await fetchText(`${dir}pack.json`, 'pack.json')
  const pack: Pack = JSON.parse(packText)
  const list: FileEntry[] = [{ name: 'pack.json', text: packText, language: 'json' }]
  if (pack.database?.file) {
    list.push({
      name: pack.database.file,
      text: await fetchText(dir + pack.database.file, pack.database.file),
      language: 'sql',
    })
  }
  return { pack, list }
}

async function loadFiles() {
  await Promise.all(
    SOURCES.map(async (src) => {
      if (files[src.key]) return
      try {
        files[src.key] = await packFiles(src.dir())
      } catch (e) {
        files[src.key] = { error: (e as Error).message }
      }
    }),
  )
}

// One .zip holding a folder named after the pack: unzip it and drop the folder on the case picker
async function downloadAll(id: string) {
  const set = loaded(id)
  const { createZip } = await import('../guide/zip')
  const zip = createZip(set.list.map((f) => ({ name: `${set.pack.id}/${f.name}`, text: f.text })))
  downloadText(zip, `${set.pack.id}.zip`, 'application/zip')
}

// README and tips links to these files open the guide's own views
const LINK_ROUTES: Record<string, string> = {
  'templates/pack.json': '/guide/templates',
  'templates/database.sql': '/guide/templates',
  ...Object.fromEntries(EXAMPLE_PACKS.map((p) => [`packs/${p.key}/pack.json`, `/guide/example#${p.key}`])),
  'packs/TIPS.md': '/guide/tips',
  'packs/README.md': '/guide',
}

async function loadTips() {
  try {
    const out = renderSections(await fetchText(`${base}packs/TIPS.md`, 'TIPS.md'), {
      baseUrl: base,
      routes: LINK_ROUTES,
    })
    tips.title = out.title
    tips.sections = out.sections
  } catch (e) {
    tips.error = (e as Error).message
  }
}

// ── Guide page ────────────────────────────────────────────────────────────────
async function loadGuide() {
  try {
    const res = await fetch(`${base}packs/README.md`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const out = renderGuide(await res.text(), { baseUrl: base, routes: LINK_ROUTES })
    title.value = out.title
    html.value = out.html
    toc.value = out.toc
  } catch (e) {
    error.value = (e as Error).message
  }
}

const viewTitle = () =>
  (
    ({
      tips: currentTip.value && `${currentTip.value.title} · Tips`,
      example: 'Example packs',
      templates: 'Templates',
    }) as Partial<Record<View, string>>
  )[view.value] ??
  (title.value || 'Writing a content pack')

// Show the section named in the URL. Opening a tip or pack from further down the
// page brings the top of the body into view, rather than jumping to the page top.
async function showLocation() {
  document.title = `${viewTitle()} · Ghost User`
  await nextTick()
  const target = route.hash && document.getElementById(decodeURIComponent(route.hash.slice(1)))
  if (target) target.scrollIntoView()
  else if (view.value === 'guide') window.scrollTo(0, 0)
  else {
    const top = (layoutEl.value?.getBoundingClientRect().top ?? 0) + window.scrollY - 16
    if (window.scrollY > top) window.scrollTo(0, top)
  }
  updateActive()
}

onMounted(async () => {
  await Promise.all([loadGuide(), loadTips(), loadFiles()])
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
    const clicked = headings.find((h) => `#${h.id}` === decodeURIComponent(location.hash))
    const top = clicked?.getBoundingClientRect().top ?? -1
    const onScreen = top >= 0 && top < window.innerHeight
    current = clicked && onScreen ? clicked.id : headings[headings.length - 1].id
  }
  activeId.value = current
  const packHeadings =
    view.value === 'example'
      ? EXAMPLE_PACKS.map((p) => document.getElementById(p.key)).filter((h): h is HTMLElement => !!h)
      : []
  activePack.value = packHeadings.filter((h) => h.getBoundingClientRect().top <= 120).at(-1)?.id ?? ''
}
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(updateActive)
}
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
function onTocClick(id: string) {
  if (view.value === 'guide' && route.hash === `#${id}`) document.getElementById(id)?.scrollIntoView()
}

// Re-clicking the example entry the URL already points at: the router won't navigate
function onExampleClick(hash: string) {
  if (view.value !== 'example' || route.hash !== hash) return
  if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}

// The guide button from inside the guide: back to its start
function onShortcut(s: (typeof SHORTCUTS)[number]) {
  if (s.group === 'guide' && view.value === 'guide' && !route.hash) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ── Copy ──────────────────────────────────────────────────────────────────────
async function copy(btn: HTMLElement, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    btn.textContent = 'copied ✓'
  } catch {
    btn.textContent = 'copy failed'
  }
  setTimeout(() => {
    btn.textContent = 'copy'
  }, 1500)
}

function onBodyClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  const btn = target.closest<HTMLElement>('.copy-btn')
  if (btn) return copy(btn, btn.parentElement?.querySelector('code')?.textContent ?? '')
  // Links to the guide's own pages navigate in the app
  const link = target.closest<HTMLElement>('a[data-route]')
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault()
    router.push(link.dataset.route!)
  }
}
</script>
