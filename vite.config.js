import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import packsIndex from './vite-plugins/packs-index.js'
import spaFallback from './vite-plugins/spa-fallback.js'

export default defineConfig({
  plugins: [vue(), packsIndex(), spaFallback()],
  base: '/ghost-user/',
  // e2e/ holds the Playwright tests (npm run test:e2e)
  test: { exclude: [...configDefaults.exclude, 'e2e/**'] },
  build: {
    // Builds go to dist/ (Vite's default, git-ignored); CI deploys it to GitHub Pages.
    // Raise the warning threshold slightly — anything over this still warns.
    chunkSizeWarningLimit: 600,

    rollupOptions: {
      output: {
        manualChunks(id) {
          // sql.js (SQLite WASM loader) — its own chunk, loaded lazily by useDb.js
          if (id.includes('node_modules/sql.js')) {
            return 'vendor-sqljs'
          }

          // Vue ecosystem in one shared chunk
          if (
              id.includes('node_modules/vue/') ||
              id.includes('node_modules/@vue/') ||
              id.includes('node_modules/vue-router') ||
              id.includes('node_modules/pinia')
          ) {
            return 'vendor-vue'
          }

          // Everything else in node_modules gets its own auto-named chunk
          // (Vite's default behaviour for remaining deps)
        },
      },
    },
  },
})