# Ghost User — SQL Forensics Game

A browser-based detective game that teaches SQL to engineers who don't use it day to day. You play a forensic analyst investigating a data breach at a fictional company: every clue is hidden in a database, and the only way to find it is to write the query.

**▶ Live demo:** https://creepingitreal.github.io/ghost-user/

<!-- TODO: add gameplay GIF (docs/media/gameplay.gif) -->

## Why

Most SQL tutorials are dry, one-off exercises. Ghost User wraps progressively harder queries in a single narrative so learners stay motivated, see why each concept matters, and practise against realistic, messy data (NULLs, external IPs, audit logs).

## Features

- **Two tracks**
  - **Basic (5 tasks)** — `SHOW TABLES`, `DESCRIBE`, `IS NULL`, `SUM`, `GROUP BY`, `LIKE`
  - **Advanced (10 tasks)** — `COUNT(DISTINCT)`, `LEFT JOIN`, `COALESCE`, aggregates, CTEs
- **Final debrief** — identify the suspect using evidence gathered across the tracks
- **In-browser SQL engine** — no backend; queries run locally against a seeded database
- **Progressive hints and solutions** — tasks solved with help are marked *assisted*
- **Gamification** — clue collection, progress tracking, timer, synthesised sound effects
- **Persistent progress** via `localStorage`, light/dark theme, mobile layout

## Tech stack

| Concern  | Choice                                              |
|----------|-----------------------------------------------------|
| UI       | Vue 3 (`<script setup>` SFCs)                       |
| State    | Pinia                                               |
| Routing  | Vue Router (hash history for GitHub Pages)          |
| SQL      | [AlaSQL](https://github.com/AlaSQL/alasql), lazy-loaded in its own chunk |
| Build    | Vite                                                |
| Hosting  | GitHub Pages (built to `docs/`)                     |

## Getting started

Requires Node.js 20.19+.

```bash
npm install
npm run dev      # start dev server
npm run build    # production build → docs/
npm run preview  # serve the production build
```

## Project structure

```
src/
├── composables/useDb.js     # AlaSQL setup, seed data, MySQL command shims
├── validators/
│   ├── basic.js             # Basic track tasks
│   └── advanced.js          # Advanced track tasks
├── stores/                  # Pinia: progress, timer, sound, theme
├── views/                   # Splash, HQ (home), Task, Final
├── components/              # Results table, modals, navigation
└── router/index.js          # Routes + task unlock guard
```

## How it works

1. `useDb()` dynamically imports AlaSQL and seeds five tables: `users`, `transactions`, `audit_logs`, `sessions`, `network_events`.
2. Each task defines a story, prompt, hints, reference solution, clue word and a `validate(result, answer)` function.
3. The learner runs queries in the editor, reads the results, and submits an answer.
4. Solving a task saves progress and unlocks the next one; the router guard blocks skipping ahead.

## Adding your own tasks

Tasks currently live in `src/validators/basic.js` and `src/validators/advanced.js`. Each entry looks like:

```js
{
  id: 6,
  story: 'Narrative shown above the editor…',
  prompt: 'The question the learner must answer',
  expectedAnswer: '42',
  clue: 'CLUEWORD',
  hints: ['Gentle nudge', 'Stronger nudge', 'Near-solution'],
  solution: 'SELECT COUNT(*) FROM users;',
  validate(res, answer) {
    if (answer?.trim() === '42') return true
    return 'Feedback shown on a wrong answer'
  },
}
```

To change the dataset, edit the `seed()` function in `src/composables/useDb.js`.

> **Planned:** a data-driven *content pack* format (schema + seed SQL + tasks as JSON/YAML) so new scenarios can be dropped in without touching code. See the [improvement checklist](docs/IMPROVEMENT-CHECKLIST.md).

## Roadmap

See [docs/IMPROVEMENT-CHECKLIST.md](docs/IMPROVEMENT-CHECKLIST.md) for the prioritised list of planned work.
