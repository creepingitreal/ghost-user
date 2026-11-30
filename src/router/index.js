import {createRouter, createWebHashHistory } from 'vue-router'
import { pinia } from '../plugins/pinia'
import { useProgressStore } from '../stores/progressStore'
import { usePackStore } from '../stores/packStore.js'
import HomeView from '../views/HomeView.vue'
import TaskView from '../views/TaskView.vue'
import FinalView from '../views/FinalView.vue'
import SplashView from "../views/SplashView.vue";

const routes = [
    { path: '/', name: 'splash', component: SplashView },
    { path: '/h-q', name: 'home', component: HomeView },
    // /final/<track> is that track's completion screen; /final is the finale
    { path: '/final/:mode?', name: 'final', component: FinalView },
    { path: '/:mode/:id(\\d+)', name: 'task', component: TaskView, props: true },
    { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
    history: createWebHashHistory(import.meta.env.BASE_URL),
    routes
})

router.beforeEach((to) => {
    if (to.name !== 'final' && to.name !== 'task') return true

    const packs    = usePackStore(pinia)
    const progress = useProgressStore(pinia)
    const trackDone = track => track.tasks.every(t => progress.isSolved(track.id, t.id))

    if (to.name === 'final') {
        if (!to.params.mode) return packs.tracks.every(trackDone) ? true : { name: 'home' }
        const track = packs.track(to.params.mode)
        return track && trackDone(track) ? true : { name: 'home' }
    }

    const track = packs.track(to.params.mode)
    if (!track) return { name: 'home' }

    const id = Number(to.params.id)
    const exists = track.tasks.some(t => t.id === id)
    if (exists && progress.isUnlocked(track.id, id)) return true

    // Unknown or locked task: send the player to where they left off in one redirect
    const resumeTask = track.tasks.find(t => !progress.isSolved(track.id, t.id)) ?? track.tasks[0]
    return { name: 'task', params: { mode: track.id, id: resumeTask.id } }
})

export default router
