<template>
  <!-- Vue 3 fragment — button + teleported modal as siblings under one root -->
  <span class="back-hq-root">
    <button class="hq-btn" :class="btnClass" @click="onClick">
      {{ label ?? `← Return to ${caseTitle}` }}
    </button>

    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="open" class="hq-overlay" @click.self="open = false">
          <div class="hq-box">
            <div class="hq-eyebrow">// NAVIGATION</div>
            <div class="hq-title">LEAVE THIS TASK?</div>

            <div class="hq-body">
              <p>Your current query and answer will be lost. Solved tasks stay saved.</p>
            </div>

            <div class="hq-actions">
              <button class="hq-action-btn discard-btn" @click="leave">
                <span class="action-icon">←</span>
                <span class="action-text">
                  <span class="action-label">LEAVE</span>
                  <span class="action-sub">Return to {{ caseTitle }}</span>
                </span>
              </button>

              <button class="hq-action-btn cancel-btn" @click="open = false">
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

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePackStore } from '../stores/packStore.js'

const props = defineProps({
  // The page has work that leaving would lose (e.g. a typed query): ask first
  unsaved: {
    type: Boolean,
    default: false,
  },
  label: {
    type: String,
    default: null,
  },
  btnClass: {
    type: String,
    default: '',
  },
})

const router    = useRouter()
const route     = useRoute()
const packStore = usePackStore()
const open      = ref(false)
const caseTitle = computed(() => packStore.meta.title)

function leave() {
  open.value = false
  router.push({ name: 'home', params: { pack: route.params.pack } })
}

function onClick() {
  if (props.unsaved) open.value = true
  else leave()
}
</script>
