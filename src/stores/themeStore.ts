import { defineStore } from 'pinia'

const STORAGE_KEY = 'theme_pref_v1'

export type ThemeMode = 'light' | 'dark'

export const useThemeStore = defineStore('theme', {
  state: () => ({
    mode: (localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark') as ThemeMode,
  }),

  actions: {
    apply() {
      const isLight = this.mode === 'light'
      document.documentElement.classList.toggle('light', isLight)
      document.body.classList.toggle('light', isLight)
      localStorage.setItem(STORAGE_KEY, this.mode)
    },

    toggle() {
      this.mode = this.mode === 'light' ? 'dark' : 'light'
      this.apply()
    },
  },
})
