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
    <p class="dz-note">
      Kept for this browser session only. Max 5 MB.
      <router-link :to="{ name: 'guide' }" target="_blank">How to write a pack</router-link>
    </p>

    <p v-if="checking" class="dz-status">
      Checking pack — validating, loading the database and running every solution…
    </p>

    <div v-if="errors.length" class="dz-errors" role="alert">
      <div class="dz-errors-title">
        ✗ This pack can't be loaded ({{ errors.length }} problem{{ errors.length === 1 ? '' : 's' }}):
      </div>
      <ul>
        <li v-for="(e, i) in errors" :key="i">{{ e }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
// Drop / choose a content pack; checks it fully, then emits the bundle (SQL inlined).
import '../assets/drop-zone.css'
import { ref } from 'vue'
import { readDataTransfer, readFileList } from '../packs/readFiles'
import { assemblePack, checkPack, toBundle, type PackFile } from '../packs/loadPack'
import type { Pack } from '../packs/types'
import { buildEngine } from '../composables/useDb'

const emit = defineEmits<{ loaded: [bundle: Pack] }>()

const dragOver = ref(false)
const checking = ref(false)
const errors = ref<string[]>([])

async function handle(readFiles: () => Promise<PackFile[]>) {
  dragOver.value = false
  errors.value = []
  checking.value = true
  try {
    const files = await readFiles()
    const { pack, sql, errors: assembleErrors } = assemblePack(files)
    if (assembleErrors.length) {
      errors.value = assembleErrors
      return
    }
    if (typeof sql !== 'string') {
      errors.value = ['database: add "file": "database.sql" (and drop that file) or inline the SQL as "sql".']
      return
    }

    const problems = await checkPack(pack, sql, (s) => buildEngine(s))
    if (problems.length) {
      errors.value = problems
      return
    }

    // checkPack found no problems, so the pack is valid
    emit('loaded', toBundle(pack as Pack, sql))
  } catch (e) {
    errors.value = [`Couldn't read the files: ${(e as Error).message}`]
  } finally {
    checking.value = false
  }
}

// Drop events always carry a DataTransfer
const onDrop = (e: DragEvent) => handle(() => readDataTransfer(e.dataTransfer as DataTransfer))
const onPick = (e: Event) => {
  const input = e.target as HTMLInputElement
  const list = [...(input.files ?? [])]
  handle(() => readFileList(list)).finally(() => {
    input.value = ''
  })
}
</script>
