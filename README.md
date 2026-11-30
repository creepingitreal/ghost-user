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
- **In-browser SQL engine** — no backend; write MySQL-style queries that run locally on SQLite (WebAssembly) against a read-only database
- **Progressive hints and solutions** — tasks solved with help are marked *assisted*
- **Gamification** — clue collection, progress tracking, timer, synthesised sound effects
- **Persistent progress** via `localStorage`, light/dark theme, mobile layout

## Tech stack

| Concern  | Choice                                              |
|----------|-----------------------------------------------------|
| UI       | Vue 3 (`<script setup>` SFCs)                       |
| State    | Pinia                                               |
| Routing  | Vue Router (hash history for GitHub Pages)          |
| SQL      | [sql.js](https://github.com/sql-js/sql.js) (SQLite → WebAssembly) + a MySQL compatibility layer, lazy-loaded |
| Build    | Vite                                                |
| Tests    | Vitest                                              |
| Hosting  | GitHub Pages (built to `docs/`)                     |

## Getting started

Requires Node.js 20.19+.

```bash
npm install
npm run dev      # start dev server
npm run build    # production build → docs/
npm test         # run unit tests (engine, MySQL layer, task solutions)
npm run preview  # serve the production build
```

## Project structure

```
src/
├── engine/
│   ├── sqlEngine.js         # SQLite database wrapper: seeding, read-only mode, execution
│   └── mysqlCompat.js       # MySQL compatibility layer (commands, functions, errors)
├── composables/useDb.js     # Lazy-loads sql.js + WASM + seed in the browser
├── packs/
│   ├── validatePack.js      # Validates content packs (JSON Schema + extra rules)
│   └── answers.js           # Answer normalisation rules
├── validators/
│   ├── basic.js             # Basic track tasks
│   └── advanced.js          # Advanced track tasks
├── stores/                  # Pinia: progress, timer, sound, theme
├── views/                   # Splash, HQ (home), Task, Final
├── components/              # Results table, modals, navigation
└── router/index.js          # Routes + task unlock guard
```

## How it works

1. `useDb()` lazy-loads SQLite (sql.js) and runs `public/db/ghost-user-db.sql` to create five tables: `users`, `transactions`, `audit_logs`, `sessions`, `network_events`. The database is then locked read-only.
2. Each query passes through the MySQL compatibility layer before SQLite runs it (see below).
3. Each task defines a story, prompt, hints, reference solution, clue word and a `validate(result, answer)` function.
4. The learner runs queries in the editor, reads the results, and submits an answer.
5. Solving a task saves progress and unlocks the next one; the router guard blocks skipping ahead.

## Supported MySQL features

Queries run on SQLite, with a compatibility layer so learners can write MySQL:

- `SHOW TABLES`, `DESCRIBE` / `DESC <table>`, `SHOW COLUMNS FROM <table>`, `SHOW CREATE TABLE <table>` — read from the live database
- MySQL functions: `NOW()`, `CURDATE()`, `CONCAT()`, `DATE_FORMAT()`, `DATEDIFF()`, `YEAR()`, `MONTH()`, `DAY()`, `HOUR()`, `MINUTE()`, `SECOND()`, `IF()` (plus `IFNULL`, `COALESCE`, backtick identifiers and `LIMIT offset, count`, which SQLite supports natively)
- Case-insensitive text comparison, matching MySQL's default collation
- MySQL-style error messages (e.g. `Unknown column 'x' in 'field list'`)
- Read-only: `INSERT`, `UPDATE`, `DELETE`, `DROP` etc. are rejected

Not supported: `USE`, `SHOW DATABASES`, stored procedures, user variables and `information_schema`. Integer division follows SQLite (`5/2 = 2`), so store decimal data as `REAL`.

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

To change the dataset, edit `public/db/ghost-user-db.sql` (SQLite-compatible SQL). `npm test` re-runs every task's reference solution against it.

> **In progress:** a data-driven *content pack* format (JSON + SQL) so new cases can be added, or their story rewritten, without touching code. See the [pack authoring guide](public/packs/README.md) and [pack.schema.json](public/packs/pack.schema.json).
