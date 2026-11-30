import {createRouter, createWebHashHistory } from 'vue-router'
import { pinia } from '../plugins/pinia'
import { useProgressStore } from '../stores/progressStore'
import HomeView from '../views/HomeView.vue'
import TaskView from '../views/TaskView.vue'
import FinalView from '../views/FinalView.vue'
import SplashView from "../views/SplashView.vue";
import { basicTasks } from '../validators/basic.js'
import { advancedTasks } from '../validators/advanced.js'

const tasksByMode = { basic: basicTasks, advanced: advancedTasks }

const routes = [
    { path: '/', name: 'splash', component: SplashView },
    { path: '/h-q', name: 'home', component: HomeView },
    { path: '/:mode(basic|advanced)/:id(\\d+)', name: 'task', component: TaskView, props: true },
    { path: '/final/:mode(basic|advanced)?', name: 'final', component: FinalView },
    { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
    history: createWebHashHistory(import.meta.env.BASE_URL),
    routes
})

router.beforeEach((to) => {
    if (to.name === 'final') {
        const progress = useProgressStore(pinia)
        const trackDone = mode => tasksByMode[mode].every(t => progress.isSolved(mode, t.id))
        // /final/basic is the Basic track-complete screen; the debrief (no mode or
        // /final/advanced) is the finale and needs every track complete.
        const allowed = to.params.mode === 'basic'
            ? trackDone('basic')
            : Object.keys(tasksByMode).every(trackDone)
        return allowed ? true : { name: 'home' }
    }

    if (to.name !== 'task') return true

    const mode = to.params.mode
    const id = Number(to.params.id)
    const tasks = tasksByMode[mode]

    const progress = useProgressStore(pinia)
    const exists = tasks.some(t => t.id === id)
    if (exists && progress.isUnlocked(mode, id)) return true

    // Unknown or locked task: send the player to where they left off in one redirect
    const resumeTask = tasks.find(t => !progress.isSolved(mode, t.id)) ?? tasks[0]
    return { name: 'task', params: { mode, id: resumeTask.id } }
})

export default router