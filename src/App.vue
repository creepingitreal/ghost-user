<template>
  <div class="app-shell">
    <div class="app-scanline" aria-hidden="true" />
    <CustomPackBanner />
    <SiteHeader />
    <main class="page-content">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import './assets/app-shell.css'
import CustomPackBanner from './components/CustomPackBanner.vue'
import SiteHeader from './components/SiteHeader.vue'
</script>
