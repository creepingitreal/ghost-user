<template>
  <!-- Shared top bar for every page with a Back control, so Back sits in the same place everywhere -->
  <header class="page-bar">
    <slot name="back">
      <router-link :to="to" class="back-link">◂ Back</router-link>
    </slot>
    <div class="page-bar-end">
      <span v-if="label" class="page-bar-eyebrow">{{ marker }}{{ label }}</span>
      <slot />
    </div>
  </header>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import '../assets/page-bar.css'

withDefaults(defineProps<{ label?: string; marker?: string; to?: RouteLocationRaw }>(), {
  label: '',
  marker: '// ',
  to: () => ({ name: 'splash' }),
})
</script>
