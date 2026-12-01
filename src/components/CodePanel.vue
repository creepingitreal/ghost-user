<template>
  <div class="code-block code-panel">
    <div class="code-toolbar">
      <!-- Tabs (or anything naming the file) can replace the file name -->
      <slot name="label"
        ><span class="code-file">{{ filename }}</span></slot
      >
      <span class="code-actions">
        <button type="button" class="tool-btn" @click="copy">{{ copyLabel }}</button>
        <button type="button" class="tool-btn" @click="download">download</button>
      </span>
    </div>
    <!-- eslint-disable-next-line vue/no-v-html -- HTML built by renderGuide.js from bundled files, text escaped -->
    <pre><code v-html="html" /></pre>
  </div>
</template>

<script setup>
// A file shown in full with copy and download buttons; the text is saved exactly as given.
import { ref, computed } from 'vue'
import { highlightJson, highlightSql } from '../guide/renderGuide.js'
import { downloadText } from '../packs/readFiles.js'

const props = defineProps({
  filename: { type: String, required: true },
  text: { type: String, required: true },
  language: { type: String, default: 'json' },
})

const html = computed(() => (props.language === 'sql' ? highlightSql : highlightJson)(props.text))
const copyLabel = ref('copy')

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    copyLabel.value = 'copied ✓'
  } catch {
    copyLabel.value = 'copy failed'
  }
  setTimeout(() => {
    copyLabel.value = 'copy'
  }, 1500)
}

function download() {
  downloadText(props.text, props.filename, props.language === 'sql' ? 'application/sql' : 'application/json')
}
</script>
