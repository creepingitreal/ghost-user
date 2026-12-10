<template>
  <div class="sql-input">
    <!-- The plain box: always there first; hidden once the smart editor has loaded -->
    <textarea
      v-show="!view"
      ref="area"
      :value="modelValue"
      :class="inputClass"
      :rows="rows"
      :placeholder="placeholder"
      :aria-label="label"
      spellcheck="false"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      @keydown.ctrl.enter.prevent="emit('run')"
      @keydown.meta.enter.prevent="emit('run')"
      @focus="emit('focus', true)"
      @blur="emit('focus', false)"
    />
    <div
      v-if="editorStore.smart"
      v-show="view"
      ref="host"
      class="cm-host"
      :class="inputClass"
      :style="{ minHeight: `${rows * 1.6}em` }"
    />
  </div>
</template>

<script setup lang="ts">
import '../assets/sql-editor.css'
import { nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import type { EditorView } from '@codemirror/view'
import { useEditorStore } from '../stores/editorStore'
import { useSchema } from '../composables/useSchema'
import { insertText } from '../editor/insertText'

const props = withDefaults(
  defineProps<{ modelValue: string; inputClass: string; placeholder: string; label?: string; rows?: number }>(),
  { label: 'SQL query', rows: 6 },
)
const emit = defineEmits<{ 'update:modelValue': [value: string]; run: []; focus: [focused: boolean] }>()

const editorStore = useEditorStore()
const schema = useSchema()
const area = ref<HTMLTextAreaElement | null>(null)
const host = ref<HTMLDivElement | null>(null)
const view = shallowRef<EditorView | null>(null)
let editor: typeof import('../editor/codemirror') | null = null

async function mountSmart() {
  editor ??= await import('../editor/codemirror')
  await nextTick()
  // The setting may have been switched off, or the screen left, while it loaded
  if (!editorStore.smart || !host.value || view.value) return
  const hadFocus = document.activeElement === area.value
  view.value = editor.createSqlEditor({
    parent: host.value,
    doc: props.modelValue,
    placeholder: props.placeholder,
    schema: schema.value,
    label: props.label,
    onChange: (doc) => emit('update:modelValue', doc),
    onRun: () => emit('run'),
    onFocus: (focused) => emit('focus', focused),
  })
  if (hadFocus) view.value.focus()
}

function unmountSmart() {
  view.value?.destroy()
  view.value = null
}

watch(
  () => editorStore.smart,
  (smart) => (smart ? mountSmart() : unmountSmart()),
  { immediate: true },
)
watch(
  () => props.modelValue,
  (doc) => view.value && editor?.setDoc(view.value, doc),
)
watch(schema, (s) => view.value && editor?.setSchema(view.value, s))
onBeforeUnmount(unmountSmart)

/** Insert text at the cursor, e.g. a table or column name from the schema panel. */
async function insert(text: string) {
  if (view.value && editor) return editor.insertAtCursor(view.value, text)
  const el = area.value
  if (!el) return
  const next = insertText(props.modelValue, el.selectionStart, el.selectionEnd, text)
  emit('update:modelValue', next.doc)
  await nextTick()
  el.focus()
  el.setSelectionRange(next.cursor, next.cursor)
}

defineExpose({
  focus: () => (view.value ? view.value.focus() : area.value?.focus()),
  insert,
})
</script>
