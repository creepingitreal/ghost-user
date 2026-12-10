<template>
  <div class="info-page">
    <PageBar label="ABOUT" />

    <section class="info-hero">
      <h1 class="info-title">About Ghost User</h1>
      <p class="info-lede">
        A detective game that teaches SQL. Every clue is hidden in a database, and the only way to find it is to write
        the query.
      </p>
      <nav class="about-toc" aria-label="On this page">
        <router-link v-for="s in SECTIONS" :key="s.id" :to="{ hash: `#${s.id}` }" class="about-toc-link">{{
          s.title
        }}</router-link>
      </nav>
    </section>

    <article class="info-body">
      <section id="what" class="about-section">
        <h2>What it is</h2>
        <p>
          You play a forensic analyst. Each case is a story (a data breach, a billing mystery) told through a real
          database. You answer the case's questions by querying it, and each answer becomes a clue. Put the clues
          together in the final debrief to solve the case.
        </p>
      </section>

      <section id="who" class="about-section">
        <h2>Who it's for</h2>
        <p>
          Engineers who don't write SQL every day: front-end developers, testers, product engineers, anyone who
          occasionally needs to dig into data. Cases start with <code>SELECT</code> and build up to joins, aggregates
          and subqueries, against realistic, messy data.
        </p>
      </section>

      <section id="own" class="about-section">
        <h2>Make your own case</h2>
        <p>
          Cases are <strong>content packs</strong>: a <code>pack.json</code> for the story and tasks, and a
          <code>database.sql</code> for the data. No code needed. Drop the files on the case picker and the app checks
          every task and runs every solution before you play. The
          <router-link :to="{ name: 'guide' }">guide</router-link> walks you through it, with templates and example
          packs.
        </p>
      </section>

      <section id="privacy" class="about-section">
        <h2>Privacy</h2>
        <p>
          Everything runs in your browser. Your queries, answers and any case you drop in are never sent anywhere.
          Progress is saved in your browser's local storage. There are no accounts and no analytics. The only request to
          another site is for the font, from Google Fonts.
        </p>
      </section>

      <section id="sql" class="about-section">
        <h2>Which SQL</h2>
        <p>
          You write <strong>MySQL</strong>-style SQL. It runs on SQLite, compiled to WebAssembly, with a compatibility
          layer for MySQL commands, functions and error messages. The database is read-only. See the
          <a :href="`${REPO}#supported-mysql-features`" target="_blank" rel="noopener">supported MySQL features</a>.
        </p>
      </section>

      <section id="limitations" class="about-section">
        <h2>Limitations</h2>
        <ul>
          <li>Supports a subset of MySQL, translated to SQLite (see the supported features above).</li>
          <li>
            Progress lives in this browser only: no accounts, no sync between devices. Clearing site data wipes it.
          </li>
          <li>Cases you drop in last only for this browser session.</li>
          <li>
            Answers are checked in the browser, so a determined player can find them. It's for practice, not exams.
          </li>
          <li>Best on a laptop or desktop: phones work, but writing SQL on them is cramped.</li>
        </ul>
      </section>

      <section id="credits" class="about-section">
        <h2>Credits</h2>
        <p>
          Made by <strong>creepingitreal</strong>. The source is on
          <a :href="REPO" target="_blank" rel="noopener">GitHub</a>.
        </p>
      </section>
    </article>
  </div>
</template>

<script setup lang="ts">
import PageBar from '../components/PageBar.vue'
import '../assets/info-page.css'
import { nextTick, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

const REPO = 'https://github.com/creepingitreal/ghost-user'

const SECTIONS = [
  { id: 'what', title: 'What it is' },
  { id: 'who', title: "Who it's for" },
  { id: 'own', title: 'Make your own case' },
  { id: 'privacy', title: 'Privacy' },
  { id: 'sql', title: 'Which SQL' },
  { id: 'limitations', title: 'Limitations' },
  { id: 'credits', title: 'Credits' },
]

const route = useRoute()

// The router doesn't scroll to #sections, so the page does it.
async function scrollToHash(hash: string) {
  await nextTick()
  if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  else window.scrollTo(0, 0)
}

onMounted(() => scrollToHash(route.hash))
watch(() => route.hash, scrollToHash)
</script>
