<template>
  <div
      class="drop-zone"
      :class="{ over: dragOver, busy: checking }"
      @dragenter.prevent="dragOver = true"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
  >
    <div class="dz-title">// LOAD YOUR OWN CASE</div>
    <p class="dz-text">
      Drop <code>pack.json</code> + <code>database.sql</code>, the pack folder, or a single-file bundle here.
    </p>
    <label class="dz-browse">
      [ CHOOSE FILES ]
      <input type="file" multiple accept=".json,.sql,application/json" @change="onPick" />
    </label>
    <p class="dz-note">Kept for this browser session only. Max 5 MB. <a :href="guideUrl" target="_blank" rel="noopener">How to write a pack</a></p>

    <p v-if="checking" class="dz-status">Checking pack — validating, loading the database and running every solution…</p>

    <div v-if="errors.length" class="dz-errors" role="alert">
      <div class="dz-errors-title">✗ This pack can't be loaded ({{ errors.length }} problem{{ errors.length === 1 ? '' : 's' }}):</div>
      <ul>
        <li v-for="(e, i) in errors" :key="i">{{ e }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup>
// Drop / choose a content pack; checks it fully, then emits the bundle (SQL inlined).
import '../assets/drop-zone.css'
import { ref } from 'vue'
import { readDataTransfer, readFileList } from '../packs/readFiles.js'
import { assemblePack, checkPack, toBundle } from '../packs/loadPack.js'
import { buildEngine } from '../composables/useDb.js'

const emit = defineEmits(['loaded'])

const dragOver = ref(false)
const checking = ref(false)
const errors   = ref([])
// The authoring guide ships with the site next to the packs
const guideUrl = `${import.meta.env.BASE_URL}packs/README.md`

async function handle(readFiles) {
  dragOver.value = false
  errors.value = []
  checking.value = true
  try {
    const files = await readFiles()
    const { pack, sql, errors: assembleErrors } = assemblePack(files)
    if (assembleErrors.length) { errors.value = assembleErrors; return }
    if (sql === null) { errors.value = ['database: add "file": "database.sql" (and drop that file) or inline the SQL as "sql".']; return }

    const problems = await checkPack(pack, sql, s => buildEngine(s))
    if (problems.length) { errors.value = problems; return }

    emit('loaded', toBundle(pack, sql))
  } catch (e) {
    errors.value = [`Couldn't read the files: ${e.message}`]
  } finally {
    checking.value = false
  }
}

const onDrop = e => handle(() => readDataTransfer(e.dataTransfer))
const onPick = e => { const list = e.target.files; handle(() => readFileList(list)).finally(() => { e.target.value = '' }) }
</script>
