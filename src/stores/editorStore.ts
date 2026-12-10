import { defineStore } from 'pinia'

const STORAGE_KEY = 'ghost-user:smart-editor'

export const SMART_EDITOR_NOTE =
  'Colours your SQL and suggests table and column names as you type. Untick for a plain text box: fewer distractions, and it works best with screen readers.'

/** The SQL editor setting: the smart editor (colours, suggestions) or a plain text box. On by default. */
export const useEditorStore = defineStore('editor', {
  state: () => ({
    smart: localStorage.getItem(STORAGE_KEY) !== 'off',
  }),

  actions: {
    setSmart(on: boolean) {
      this.smart = on
      try {
        localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
      } catch {}
    },
  },
})
