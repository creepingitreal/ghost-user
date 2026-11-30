import { createRouter, createWebHistory } from 'vue-router'
import { pinia } from '../plugins/pinia'
import { useProgressStore } from '../stores/progressStore'
import { usePackStore } from '../stores/packStore.js'
import { legacyHashRedirect, LEGACY_PACK } from './legacy.js'
import { isTaskUnlocked, resumeTask } from '../packs/packModel.js'
import HomeView from '../views/HomeView.vue'
import TaskView from '../views/TaskView.vue'
import FinalView from '../views/FinalView.vue'
import SplashView from "../views/SplashView.vue";
import NotFoundView from '../views/NotFoundView.vue'
import { notFoundRoute, setNotFound } from './notFound.js'

// Clean URLs, e.g. /ghost-user/nexus-breach/basic/count-user-columns. On GitHub Pages,
// deep links are served by 404.html (a copy of index.html made at build time).
const routes = [
    { path: '/', name: 'splash', component: SplashView },
    // Before /:pack, so "guide" is never read as a pack id (the id is reserved)
    { path: '/guide', name: 'guide', component: () => import('../views/GuideView.vue') },
    // Tips and pack files open alone in the guide's body
    { path: '/guide/tips/:tip?', name: 'guide-tips', component: () => import('../views/GuideView.vue') },
    { path: '/guide/example', name: 'guide-example', component: () => import('../views/GuideView.vue') },
    { path: '/guide/templates', name: 'guide-templates', component: () => import('../views/GuideView.vue') },
    { path: '/:pack', name: 'home', component: HomeView },
    // HQ used to live at /:pack/hq; keep old links working
    { path: '/:pack/hq', redirect: to => ({ name: 'home', params: { pack: to.params.pack } }) },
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
    const packs    = usePackStore(pinia)
    const progress = useProgressStore(pinia)

    // A fresh navigation: forget why the last one was "not found"
    if (to.name !== 'not-found') setNotFound({})

    if (to.name === 'splash' && to.hash.startsWith('#/')) {
        if (packs.pack?.id !== LEGACY_PACK) await packs.openPackById(LEGACY_PACK)
        return legacyHashRedirect(to.hash, id => packs.track(id))
    }

    if (!to.params.pack) return true

    // The URL names the pack: load it if it isn't the one in play
    if (packs.pack?.id !== to.params.pack) {
        const opened = await packs.openPackById(to.params.pack)
        if (!opened) return notFoundRoute(to, { kind: 'pack', pack: to.params.pack })
    }

    if (to.name === 'home') return true

    const isSolved  = (trackId, taskId) => progress.isSolved(trackId, taskId)
    const trackDone = track => track.tasks.every(t => isSolved(track.id, t.id))

    if (to.name === 'final') {
        if (!to.params.track) return packs.tracks.every(trackDone) ? true : { name: 'home', params: to.params }
        const track = packs.track(to.params.track)
        if (!track) return notFoundRoute(to, { kind: 'track', pack: to.params.pack, track: to.params.track })
        return trackDone(track) ? true : { name: 'home', params: { pack: to.params.pack } }
    }

    const track = packs.track(to.params.track)
    if (!track) return notFoundRoute(to, { kind: 'track', pack: to.params.pack, track: to.params.track })
    if (!track.tasks.some(t => t.id === to.params.task)) {
        return notFoundRoute(to, { kind: 'task', pack: to.params.pack, track: track.id, task: to.params.task })
    }
    if (isTaskUnlocked(track, to.params.task, isSolved)) return true

    // Locked task: send the player to where they left off in one redirect
    return { name: 'task', params: { pack: to.params.pack, track: track.id, task: resumeTask(track, isSolved).id } }
})

export default router
