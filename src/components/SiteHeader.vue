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
      <button
        type="button"
        class="theme-toggle"
        :aria-label="theme.mode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'"
        :aria-pressed="theme.mode === 'light'"
        :title="theme.mode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'"
        @click="theme.toggle()"
      >
        <span aria-hidden="true">{{ theme.mode === 'light' ? '🌙' : '☀️' }}</span>
      </button>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { useThemeStore } from '../stores/themeStore'

const theme = useThemeStore()

const ascii = [
  '  ____ _               _   _   _               ',
  ' / ___| |__   ___  ___| |_| | | |___  ___ _ __ ',
  "| |  _| '_ \\ / _ \\/ __| __| | | / __|/ _ \\ '__|",
  '| |_| | | | | (_) \\__ \\ |_| |_| \\__ \\  __/ |   ',
  ' \\____|_| |_|\\___/|___/\\__|\\___/|___/\\___|_|   ',
].join('\n')
</script>
