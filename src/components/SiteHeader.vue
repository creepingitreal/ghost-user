<template>
  <header class="app-header">
    <router-link :to="{ name: 'splash' }" class="app-brand" aria-label="Ghost User — case picker">
      <pre class="app-logo" aria-hidden="true">{{ ascii }}</pre>
      <span class="app-tagline">SQL FORENSICS // MYSQL DIALECT</span>
    </router-link>
    <nav class="app-menu" aria-label="Site">
      <router-link :to="{ name: 'about' }">ABOUT</router-link>
      <span aria-hidden="true">·</span>
      <router-link :to="{ name: 'guide' }">GUIDE</router-link>
      <span aria-hidden="true">·</span>
      <router-link :to="{ name: 'how-to-play' }">HOW TO PLAY</router-link>
    </nav>
  </header>
</template>

<script setup lang="ts">
const ascii = [
  '  ____ _               _   _   _               ',
  ' / ___| |__   ___  ___| |_| | | |___  ___ _ __ ',
  "| |  _| '_ \\ / _ \\/ __| __| | | / __|/ _ \\ '__|",
  '| |_| | | | | (_) \\__ \\ |_| |_| \\__ \\  __/ |   ',
  ' \\____|_| |_|\\___/|___/\\__|\\___/|___/\\___|_|   ',
].join('\n')
</script>
