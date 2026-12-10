<template>
  <!-- Vue 3 fragment — button + teleported modal as siblings under one root -->
  <span class="back-hq-root">
    <button type="button" class="back-link" :class="btnClass" @click="onClick">
      {{ label ?? '◂ Back' }}
    </button>

    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="open" class="hq-overlay" @click.self="dismiss">
          <div
            ref="dialog"
            class="hq-box"
            role="alertdialog"
            aria-modal="true"
            :aria-labelledby="`${id}-title`"
            :aria-describedby="`${id}-body`"
            tabindex="-1"
          >
            <div class="hq-eyebrow">// NAVIGATION</div>
            <div :id="`${id}-title`" class="hq-title">LEAVE THIS TASK?</div>

            <div :id="`${id}-body`" class="hq-body">
              <p>Your current query and answer will be lost. Solved tasks stay saved.</p>
            </div>

            <div class="hq-actions">
              <button type="button" class="hq-action-btn discard-btn" @click="leave">
                <span class="action-icon">←</span>
                <span class="action-text">
                  <span class="action-label">LEAVE</span>
                  <span class="action-sub">Back to {{ caseTitle }}</span>
                </span>
              </button>

              <button ref="stayBtn" type="button" class="hq-action-btn cancel-btn" @click="dismiss">
                <span class="action-icon">✓</span>
                <span class="action-text">
                  <span class="action-label">STAY ON THIS PAGE</span>
                  <span class="action-sub">Continue the investigation</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </span>
</template>

<script setup lang="ts">
import { ref, computed, useId } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePackStore } from '../stores/packStore'
import { useFocusTrap } from '../composables/useFocusTrap'

const props = withDefaults(
  defineProps<{
    /** The page has work that leaving would lose (e.g. a typed query): ask first. */
    unsaved?: boolean
    label?: string | null
    btnClass?: string
  }>(),
  { unsaved: false, label: null, btnClass: '' },
)

const router = useRouter()
const route = useRoute()
const packStore = usePackStore()
const open = ref(false)
const id = useId()
const dialog = ref<HTMLDivElement | null>(null)
const stayBtn = ref<HTMLButtonElement | null>(null)
const caseTitle = computed(() => packStore.meta.title)

function dismiss() {
  open.value = false
}

function leave() {
  dismiss()
  router.push({ name: 'home', params: { pack: route.params.pack } })
}

useFocusTrap(open, dialog, stayBtn, dismiss)

function onClick() {
  if (props.unsaved) open.value = true
  else leave()
}
</script>
