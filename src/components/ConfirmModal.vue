<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="open" class="cm-overlay" @click.self="emit('cancel')">
        <div
          ref="dialog"
          class="cm-box"
          role="alertdialog"
          aria-modal="true"
          :aria-labelledby="`${id}-title`"
          :aria-describedby="`${id}-body`"
          tabindex="-1"
        >
          <div class="cm-eyebrow">// SYSTEM WARNING</div>
          <div :id="`${id}-title`" class="cm-title">{{ title }}</div>
          <div :id="`${id}-body`" class="cm-body">
            <p>{{ message }}</p>
            <p v-if="detail" class="cm-sub">{{ detail }}</p>
          </div>
          <div class="cm-actions">
            <button ref="cancelBtn" type="button" class="cm-btn cm-cancel" @click="emit('cancel')">[ CANCEL ]</button>
            <button type="button" class="cm-btn cm-confirm" @click="emit('confirm')">[ {{ confirmLabel }} ]</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import '../assets/confirm-modal.css'
import { ref, toRef, useId } from 'vue'
import { useFocusTrap } from '../composables/useFocusTrap'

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

const id = useId()
const dialog = ref<HTMLDivElement | null>(null)
const cancelBtn = ref<HTMLButtonElement | null>(null)

useFocusTrap(toRef(props, 'open'), dialog, cancelBtn, () => emit('cancel'))
</script>
