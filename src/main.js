import App from './App.vue'
import { createApp } from 'vue'
import { useThemeStore } from './stores/themeStore'
import { usePackStore, fetchBuiltinPack } from './stores/packStore.js'
import { pinia } from "./plugins/pinia.js";
import router from './router'
import './assets/style.css'

// The pack loader (case picker) replaces this default in the next step
const DEFAULT_PACK = 'nexus-breach'

async function start() {
    const app = createApp(App)
    app.use(pinia)

    const theme = useThemeStore()
    theme.apply()

    try {
        usePackStore().setPack(await fetchBuiltinPack(DEFAULT_PACK))
    } catch (err) {
        console.error('[main] failed to load pack:', err)
        document.getElementById('app').innerHTML =
            '<p style="font-family:monospace;padding:2rem">Couldn\'t load the case files. Check your connection and reload the page.</p>'
        return
    }

    app.use(router)
    app.mount('#app')
}

start()
