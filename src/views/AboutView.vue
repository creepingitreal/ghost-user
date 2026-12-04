<template>
  <div class="about">
    <div class="scanline" />

    <header class="about-top">
      <a v-if="canGoBack" href="#" class="about-back" @click.prevent="router.back()">◂ Back</a>
      <router-link v-else :to="{ name: 'splash' }" class="about-back">◂ Back to cases</router-link>
      <span class="about-eyebrow">// ABOUT</span>
    </header>

    <section class="about-hero">
      <h1 class="about-title">About Ghost User</h1>
      <p class="about-lede">
        A detective game that teaches SQL. Every clue is hidden in a database, and the only way to find it is to write
        the query.
      </p>
      <nav class="about-toc" aria-label="On this page">
        <router-link v-for="s in SECTIONS" :key="s.id" :to="{ hash: `#${s.id}` }" class="about-toc-link">{{
          s.title
        }}</router-link>
      </nav>
    </section>

    <article class="about-body">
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

      <section id="how-to-play" class="about-section">
        <h2>How to play</h2>
        <ol class="about-steps">
          <li><strong>Open a case</strong> from the case picker.</li>
          <li><strong>Pick a track.</strong> Each track is a series of tasks that unlock in order.</li>
          <li>
            <strong>Write a query</strong> in the editor and run it with <kbd>Ctrl</kbd>+<kbd>Enter</kbd> (or
            <strong>▶ Run Query</strong>). Explore the tables with <code>SHOW TABLES</code> and
            <code>DESCRIBE &lt;table&gt;</code>.
          </li>
          <li><strong>Submit your answer</strong>, read from your results. A right answer reveals a clue.</li>
          <li>
            <strong>Finish every track</strong> to unlock the <strong>Final Debrief</strong>, where one last query names
            the culprit.
          </li>
        </ol>
        <p>
          <strong>Stuck?</strong> Each task has up to three hints, from a gentle nudge to nearly the answer. You can
          also show the solution; the task then counts as <em>assisted</em>. Clues marked <strong>★</strong> are needed
          later, so keep an eye on them.
        </p>
        <p>Your progress and time save automatically as you go.</p>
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
import '../assets/about-view.css'
import { nextTick, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const REPO = 'https://github.com/creepingitreal/ghost-user'

const SECTIONS = [
  { id: 'what', title: 'What it is' },
  { id: 'who', title: "Who it's for" },
  { id: 'how-to-play', title: 'How to play' },
  { id: 'own', title: 'Make your own case' },
  { id: 'privacy', title: 'Privacy' },
  { id: 'sql', title: 'Which SQL' },
  { id: 'limitations', title: 'Limitations' },
  { id: 'credits', title: 'Credits' },
]

const route = useRoute()
const router = useRouter()
// Came from another page in the app: go back there rather than to the picker
const canGoBack = Boolean(window.history.state?.back)

// The router doesn't scroll to #sections, so the page does it (e.g. /about#how-to-play)
async function scrollToHash(hash: string) {
  await nextTick()
  if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  else window.scrollTo(0, 0)
}

onMounted(() => scrollToHash(route.hash))
watch(() => route.hash, scrollToHash)
</script>
