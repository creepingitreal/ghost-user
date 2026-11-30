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
    { path: '/', name: '/', component: SplashView },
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
        // FinalView defaults to the advanced debrief when no mode is given
        const mode = to.params.mode || 'advanced'
        const progress = useProgressStore(pinia)
        const complete = tasksByMode[mode].every(t => progress.isSolved(mode, t.id))
        return complete ? true : { name: 'home' }
    }

    if (to.name !== 'task') return true

    const mode = to.params.mode
    const id = Number(to.params.id)

    const progress = useProgressStore(pinia)
    if (id === 1) return true

    return progress.isUnlocked(mode, id)
        ? true
        : { name: 'task', params: { mode, id: id - 1 } }
})

export default router