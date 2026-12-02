<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="open" class="cm-overlay" @click.self="emit('cancel')">
        <div class="cm-box" role="alertdialog" aria-modal="true" aria-labelledby="cm-title" aria-describedby="cm-body">
          <div class="cm-eyebrow">// SYSTEM WARNING</div>
          <div id="cm-title" class="cm-title">{{ title }}</div>
          <div id="cm-body" class="cm-body">
            <p>{{ message }}</p>
            <p v-if="detail" class="cm-sub">{{ detail }}</p>
          </div>
          <div class="cm-actions">
            <button ref="cancelBtn" class="cm-btn cm-cancel" @click="emit('cancel')">[ CANCEL ]</button>
            <button class="cm-btn cm-confirm" @click="emit('confirm')">[ {{ confirmLabel }} ]</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import '../assets/confirm-modal.css'
import { ref, watch, nextTick, onUnmounted } from 'vue'

const props = withDefaults(
  defineProps<{
    open?: boolean
    title?: string
    message?: string
    detail?: string
    confirmLabel?: string
  }>(),
  {
    open: false,
    title: 'RESET PROGRESS?',
    message: 'Are you sure you want to reset progress?',
    detail: '',
    confirmLabel: 'RESET PROGRESS',
  },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const cancelBtn = ref<HTMLButtonElement | null>(null)

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('cancel')
}

// Default focus to the safe action and allow Escape to dismiss
watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      cancelBtn.value?.focus()
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
)

onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>
