<template>
  <div class="nf">
    <div class="scanline" />
    <div class="nf-box" role="alert">
      <div class="nf-eyebrow">// ERROR 404</div>
      <h1 class="nf-title">CASE FILE NOT FOUND</h1>
      <p class="nf-message">{{ message }}</p>
      <code class="nf-path">{{ address }}</code>
      <div class="nf-actions">
        <router-link v-if="hqPack" :to="{ name: 'home', params: { pack: hqPack.id } }" class="nf-btn">
          [ GO TO {{ hqPack.title.toUpperCase() }} ]
        </router-link>
        <router-link :to="{ name: 'splash' }" class="nf-btn secondary">[ CHOOSE A CASE ]</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import '../assets/not-found.css'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePackStore } from '../stores/packStore'
import { notFound } from '../router/notFound'

const route = useRoute()
const packStore = usePackStore()

const address = computed(() => `${import.meta.env.BASE_URL.replace(/\/$/, '')}${route.fullPath}`)

// A pack the player can be sent to: the one named in the URL, if it exists
const packTitle = (id: string | null) => {
  if (packStore.pack?.id === id) return packStore.meta.title
  return packStore.index.find((e) => e.id === id)?.title ?? packStore.customs.find((p) => p.id === id)?.meta.title
}
const firstSegment = computed(() => ([] as string[]).concat(route.params.pathMatch ?? [])[0])
const hqPack = computed(() => {
  const id = notFound.kind && notFound.kind !== 'pack' ? notFound.pack : firstSegment.value
  const title = id && packTitle(id)
  return title ? { id, title } : null
})

const message = computed(() => {
  switch (notFound.kind) {
    case 'pack':
      return `There's no case called “${notFound.pack}”. It may have been a custom case from another browser session.`
    case 'track':
      return `“${packTitle(notFound.pack)}” has no track called “${notFound.track}”.`
    case 'task': {
      const track = notFound.track ? packStore.track(notFound.track) : null
      return `The ${track?.title ?? notFound.track} track has no task called “${notFound.task}”.`
    }
    default:
      return "There's nothing at this address."
  }
})
</script>
