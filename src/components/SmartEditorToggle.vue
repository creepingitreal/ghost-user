<template>
  <div class="smart-toggle-wrap">
    <label class="smart-toggle">
      <input type="checkbox" :checked="editorStore.smart" @change="onChange" />
      <strong>Smart SQL editor</strong>
    </label>
    <p v-if="!compact" class="smart-toggle-note">{{ SMART_EDITOR_NOTE }}</p>
  </div>
</template>

<script setup lang="ts">
import '../assets/sql-editor.css'
import { useEditorStore, SMART_EDITOR_NOTE } from '../stores/editorStore'

defineProps<{ compact?: boolean }>()
const editorStore = useEditorStore()
const onChange = (e: Event) => editorStore.setSmart((e.target as HTMLInputElement).checked)
</script>
