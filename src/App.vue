<template>
  <div class="app-shell">
    <div class="app-scanline" aria-hidden="true" />
    <div class="app-corners" aria-hidden="true">
      <span class="app-corner app-corner-tl" />
      <span class="app-corner app-corner-tr" />
      <span class="app-corner app-corner-bl" />
      <span class="app-corner app-corner-br" />
    </div>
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
