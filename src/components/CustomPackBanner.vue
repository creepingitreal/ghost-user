<template>
  <div v-if="show" class="custom-banner" role="status">
    <span class="cb-tag">CUSTOM CASE</span>
    <span class="cb-text">
      “{{ packStore.meta.title }}” is loaded for this browser session{{
        packStore.replacesBuiltin ? ', replacing the built-in version' : ''
      }}.
      <strong v-if="!packStore.customSaved">It's too large to keep — reloading the page will remove it.</strong>
    </span>
    <router-link :to="{ name: 'splash' }" class="cb-link">Change case</router-link>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePackStore } from '../stores/packStore'

const route = useRoute()
const packStore = usePackStore()
const show = computed(() => packStore.isCustom && route.name !== 'splash')
</script>

<style scoped>
.custom-banner {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  padding: 0.45rem 1rem;
  background: rgba(255, 204, 0, 0.1);
  border-bottom: 1px solid rgba(255, 204, 0, 0.45);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--text);
}

.cb-tag {
  color: var(--amber);
  letter-spacing: 0.15em;
  font-size: 0.6rem;
}

.cb-text strong {
  color: var(--amber);
  font-weight: normal;
}

.cb-link {
  margin-left: auto;
  color: var(--amber);
}
</style>
