import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { pinia } from '../plugins/pinia'
import { useProgressStore } from '../stores/progressStore'
import { usePackStore } from '../stores/packStore'
import { legacyHashRedirect, LEGACY_PACK } from './legacy'
import { isTaskUnlocked, resumeTask } from '../packs/packModel'
import type { Track } from '../packs/types'
import HomeView from '../views/HomeView.vue'
import TaskView from '../views/TaskView.vue'
import FinalView from '../views/FinalView.vue'
import SplashView from '../views/SplashView.vue'
import NotFoundView from '../views/NotFoundView.vue'
import { notFoundRoute, setNotFound } from './notFound'
import { rememberPage } from './menuReturn'

// Clean URLs, e.g. /ghost-user/nexus-breach/basic/count-user-columns. On GitHub Pages,
// deep links are served by 404.html (a copy of index.html made at build time).
const routes: RouteRecordRaw[] = [
  { path: '/', name: 'splash', component: SplashView },
  // These top-level pages use reserved pack ids.
  { path: '/about', name: 'about', component: () => import('../views/AboutView.vue') },
  { path: '/how-to-play', name: 'how-to-play', component: () => import('../views/HowToPlayView.vue') },
  { path: '/guide', name: 'guide', component: () => import('../views/GuideView.vue') },
  // Tips and pack files open alone in the guide's body
  { path: '/guide/tips/:tip?', name: 'guide-tips', component: () => import('../views/GuideView.vue') },
  { path: '/guide/example', name: 'guide-example', component: () => import('../views/GuideView.vue') },
  { path: '/guide/templates', name: 'guide-templates', component: () => import('../views/GuideView.vue') },
  { path: '/:pack', name: 'home', component: HomeView },
  // HQ used to live at /:pack/hq; keep old links working
  { path: '/:pack/hq', redirect: (to) => ({ name: 'home', params: { pack: to.params.pack } }) },
  // /final/<track> is that track's completion screen; /final is the finale
  { path: '/:pack/final/:track?', name: 'final', component: FinalView },
  { path: '/:pack/:track/:task', name: 'task', component: TaskView },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  if (to.name === 'about' && to.hash === '#how-to-play') return { name: 'how-to-play', query: to.query }

  const packs = usePackStore(pinia)
  const progress = useProgressStore(pinia)

  // A fresh navigation: forget why the last one was "not found"
  if (to.name !== 'not-found') setNotFound({})

  if (to.name === 'splash' && to.hash.startsWith('#/')) {
    if (packs.pack?.id !== LEGACY_PACK) await packs.openPackById(LEGACY_PACK)
    return legacyHashRedirect(to.hash, (id) => packs.track(id)) ?? true
  }

  // These params come from single segments (/:pack/:track/:task), never repeated ones
  const { pack, track: trackId, task } = to.params as Partial<Record<'pack' | 'track' | 'task', string>>
  if (!pack) return true

  // The URL names the pack: load it if it isn't the one in play
  if (packs.pack?.id !== pack) {
    const opened = await packs.openPackById(pack)
    if (!opened) return notFoundRoute(to, { kind: 'pack', pack })
  }

  if (to.name === 'home') return true

  const isSolved = (trackId: string, taskId: string) => progress.isSolved(trackId, taskId)
  const trackDone = (track: Track) => track.tasks.every((t) => isSolved(track.id, t.id))

  if (to.name === 'final') {
    if (!trackId) return packs.tracks.every(trackDone) ? true : { name: 'home', params: { pack } }
    const track = packs.track(trackId)
    if (!track) return notFoundRoute(to, { kind: 'track', pack, track: trackId })
    return trackDone(track) ? true : { name: 'home', params: { pack } }
  }

  const track = trackId ? packs.track(trackId) : null
  if (!track) return notFoundRoute(to, { kind: 'track', pack, track: trackId ?? null })
  if (!task || !track.tasks.some((t) => t.id === task)) {
    return notFoundRoute(to, { kind: 'task', pack, track: track.id, task: task ?? null })
  }
  if (isTaskUnlocked(track, task, isSolved)) return true

  // Locked task: send the player to where they left off in one redirect
  return { name: 'task', params: { pack, track: track.id, task: resumeTask(track, isSolved).id } }
})

router.afterEach((to) => rememberPage(to))

export default router
