<template>
  <div class="info-page">
    <PageBar label="HOW TO PLAY" />

    <section class="info-hero">
      <h1 class="info-title">How to play</h1>
    </section>

    <article class="info-body info-instructions">
      <ol>
        <li><strong>Open a case</strong> from the case picker.</li>
        <li><strong>Pick a track.</strong> Each track is a series of tasks that unlock in order.</li>
        <li>
          <strong>Write a query</strong> in the editor and run it with <kbd>Ctrl</kbd>+<kbd>Enter</kbd>
          (<kbd>Cmd</kbd>+<kbd>Enter</kbd> on a Mac), or select <strong>▶ Run Query</strong>. Explore the tables with
          <code>SHOW TABLES</code> and <code>DESCRIBE &lt;table&gt;</code>.
        </li>
        <li><strong>Submit your answer</strong>, read from your results. A right answer reveals a clue.</li>
        <li>
          <strong>Finish every track</strong> to unlock the <strong>Final Debrief</strong>, where one last query names
          the culprit.
        </li>
      </ol>
      <p>
        <strong>Stuck?</strong> Each task has up to three hints, from a gentle nudge to nearly the answer. You can also
        show the solution; the task then counts as <em>assisted</em>. Clues marked <strong>★</strong> are needed later,
        so keep an eye on them.
      </p>
      <p>Your progress and time save automatically as you go.</p>
    </article>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import PageBar from '../components/PageBar.vue'
import '../assets/info-page.css'

onMounted(() => window.scrollTo(0, 0))
</script>
