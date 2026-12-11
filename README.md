# Ghost User — SQL Forensics Game

A browser-based detective game that teaches SQL to engineers who don't use it day to day. You play a forensic analyst investigating a data breach at a fictional company: every clue is hidden in a database, and the only way to find it is to write the query.

**▶ [Play Ghost User in your browser](https://creepingitreal.github.io/ghost-user/)**: no install or sign-up, and your progress is saved in your browser.

![Gameplay: open a case, investigate with SQL, inspect query results, and uncover a clue](docs/media/gameplay.gif)

## Why

Most SQL tutorials are dry, one-off exercises. Ghost User wraps progressively harder queries in a single narrative so learners stay motivated, see why each concept matters, and practise against realistic, messy data (NULLs, external IPs, audit logs).

## Features

- **Two tracks**
  - **Basic (5 tasks)** — `SHOW TABLES`, `DESCRIBE`, `IS NULL`, `SUM`, `GROUP BY`, `LIKE`
  - **Advanced (10 tasks)** — `COUNT(DISTINCT)`, `LEFT JOIN`, `COALESCE`, aggregates, CTEs
- **Final debrief** — once both tracks are done, combine the evidence board into one last query to find who really opened the door
- **Smart SQL editor** — SQL colouring and suggestions from the case's own tables and columns; switch it off for a plain text box
- **Schema panel** — every table and column with its type, primary keys and likely joins (`user_id` → `users.id`); click a name to add it to your query
- **Keyboard navigation** — navigate links and controls with Tab / Shift+Tab, activate with Enter / Space, and follow a visible focus indicator throughout the app
- **In-browser SQL engine** — no backend; write MySQL-style queries that run locally on SQLite (WebAssembly) against a read-only database
- **Progressive hints and solutions** — tasks solved after viewing the solution are marked _assisted_, and hints used are recorded
- **Gamification** — clues and an evidence board, progress tracking, timer, synthesised sound effects
- **Results summaries** — after each track and the case: time, attempts, hints and assisted per task, with a spoiler-free result to copy or share
- **Content packs** — the case (story, tasks, database) is plain JSON + SQL in `public/packs/`, validated against a JSON Schema
- **Case picker + drag-and-drop** — choose a built-in case, or drop your own pack; it's validated and every solution is run before you play
- **Persistent progress** via `localStorage`, light/dark theme, mobile layout
- **About and How to play** — what the game is, privacy and limitations at `/about`; gameplay instructions at `/how-to-play`; both, plus the guide, in the shared header menu
- **Shared page shell** — one header, scanline overlay and CRT corner frame on every screen; one top bar so ◂ Back sits in the same place everywhere

## Tech stack

| Concern | Choice                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------ |
| UI      | Vue 3 (`<script setup>` SFCs), TypeScript                                                                    |
| State   | Pinia                                                                                                        |
| Routing | Vue Router, clean URLs (`404.html` fallback on GitHub Pages)                                                 |
| SQL     | [sql.js](https://github.com/sql-js/sql.js) (SQLite → WebAssembly) + a MySQL compatibility layer, lazy-loaded |
| Editor  | [CodeMirror 6](https://codemirror.net/) with MySQL SQL, lazy-loaded; a plain text box when switched off      |
| Build   | Vite                                                                                                         |
| Tests   | Vitest (unit), Playwright (end-to-end)                                                                       |
| Linting | ESLint (`eslint-plugin-vue`), Prettier                                                                       |
| Hosting | GitHub Pages, deployed by GitHub Actions on push to `master`                                                 |

## Getting started

Requires Node.js 20.19+.

```bash
npm install
npm run dev       # start dev server
npm run build     # production build → dist/
npm test          # run unit tests (engine, MySQL layer, pack validation, every pack's solutions)
npm run lint      # check code with ESLint
npm run format    # format everything with Prettier (format:check to only check)
npm run typecheck # check types with vue-tsc
npm run test:e2e  # in Chromium, against the production build: play every case, load your own pack
                  # (first time: npx playwright install chromium)
npm run preview   # serve the production build
```

## Project structure

```
src/
├── engine/
│   ├── types.ts             # ResultSet and Engine types
│   ├── sqlEngine.ts         # SQLite database wrapper: seeding, read-only mode, execution
│   └── mysqlCompat.ts       # MySQL compatibility layer (commands, functions, errors)
├── composables/
│   ├── useDb.ts             # Lazy-loads sql.js + WASM + the active pack's database
│   └── useEvidence.ts       # Evidence board: clues found so far
├── packs/
│   ├── types.ts             # Pack, Track, Task… types (pack.json shapes + view models)
│   ├── validatePack.ts      # Validates content packs (JSON Schema + extra rules)
│   ├── answers.ts           # Answer normalisation and checking rules
│   ├── clueRefs.ts          # [CLUE] reference parsing, "needed later" clues
│   ├── packModel.ts         # Turns pack.json into track/task view models
│   ├── loadPack.ts          # Assembles and checks dropped packs (schema + solutions)
│   └── readFiles.ts         # Reads dropped files/folders, downloads bundles
├── stores/                  # Pinia: pack, progress, timer, sound, theme
├── views/                   # Splash, HQ (home), Task, Final, Guide, About, How to play
├── components/              # Site header, page bar, results table, evidence list, modals
├── router/                  # Routes, pack loading from the URL, unlock guard, menu-page Back target, legacy #/ redirects
└── test-utils/              # Helpers shared by the unit tests (in-memory storage)

vite-plugins/
├── packs-index.js           # Generates packs/index.json from public/packs/*/pack.json
└── spa-fallback.js          # Copies index.html to 404.html so deep links work on GitHub Pages

public/packs/
├── README.md                # Pack authoring guide
├── pack.schema.json         # JSON Schema for packs
├── nexus-breach/            # The Nexus Breach: pack.json + database.sql
└── double-charge/           # The Double Charge: pack.json + database.sql
```

## Architecture

Built-in packs are indexed at build time and fetched by `packStore`. A dropped pack is assembled and checked before it becomes active. Both feed the same views and query engine:

```mermaid
flowchart TD
  Builtin["Built-in pack folders"] --> Index["Generated picker index"]
  Builtin -->|selected pack files| PackStore["packStore<br/>active pack"]
  Index --> PackStore

  Dropped["Dropped pack files"] --> Reader["readFiles + assemblePack"]
  Reader --> Check["checkPack<br/>validatePack + run reference solutions"]
  Reader --> CheckEngine["Validation SQL engine"]
  CheckEngine --> Check
  Check -->|all checks pass| PackStore

  PackStore --> Views["Vue views"]
  Views --> UseDb["useDb<br/>lazy-load active database"]
  UseDb --> Engine["sqlEngine<br/>sql.js + MySQL compatibility"]
  Engine --> Results["Query result sets"]
  Results --> Views
  Views --> Progress["progressStore"]
  Progress --> LocalStorage["localStorage<br/>per-pack progress"]
  PackStore --> SessionStorage["sessionStorage<br/>dropped packs"]
```

The main code paths are [`loadPack.ts`](src/packs/loadPack.ts), [`validatePack.ts`](src/packs/validatePack.ts), [`sqlEngine.ts`](src/engine/sqlEngine.ts), [`useDb.ts`](src/composables/useDb.ts), [`packStore.ts`](src/stores/packStore.ts) and [`progressStore.ts`](src/stores/progressStore.ts).

## How it works

1. `useDb()` lazy-loads SQLite (sql.js) and runs the active pack's `database.sql` (e.g. `public/packs/nexus-breach/`) to create its tables (for The Nexus Breach: `users`, `transactions`, `audit_logs`, `sessions`, `network_events`). The database is then locked read-only.
2. Each query passes through the MySQL compatibility layer before SQLite runs it (see below).
3. Each task in the pack defines a story, prompt, 1–3 hints, a reference solution, a clue (word + evidence note) and a `check` describing the expected answer.
4. The learner runs queries in the editor, reads the results, and submits an answer.
5. Solving a task saves progress and unlocks the next one; the router guard blocks skipping ahead.
6. Screens are driven entirely by the active pack: any number of tracks, with URLs like `/ghost-user/nexus-breach/basic/count-user-columns` (pack / track / task slug) and `/ghost-user/nexus-breach` (the case's HQ). The Final Debrief unlocks when every track is complete. Old `#/…` links redirect to their new URLs, and unknown addresses show a "Case file not found" screen.

## Supported MySQL features

Queries run on SQLite, with a compatibility layer so learners can write MySQL:

- `SHOW TABLES`, `DESCRIBE` / `DESC <table>`, `SHOW COLUMNS FROM <table>`, `SHOW CREATE TABLE <table>` — read from the live database
- MySQL functions: `NOW()`, `CURDATE()`, `CONCAT()`, `DATE_FORMAT()`, `DATEDIFF()`, `YEAR()`, `MONTH()`, `DAY()`, `HOUR()`, `MINUTE()`, `SECOND()`, `IF()` (plus `IFNULL`, `COALESCE`, backtick identifiers and `LIMIT offset, count`, which SQLite supports natively)
- Case-insensitive text comparison, matching MySQL's default collation
- MySQL-style error messages (e.g. `Unknown column 'x' in 'field list'`)
- Several `;`-separated statements in one run, each with its own result table; a query that matches nothing keeps its column headers and says "Empty set"
- Read-only: `INSERT`, `UPDATE`, `DELETE`, `DROP` etc. are rejected

Not supported: `USE`, `SHOW DATABASES`, stored procedures, user variables and `information_schema`. Integer division follows SQLite (`5/2 = 2`), so store decimal data as `REAL`.

## Decisions & trade-offs

- **Client-only:** the app and its database run in the browser, so it can be hosted as a static site without an API or database server. Progress stays in this browser; it is not synced between devices, and dropped packs are kept for the current browser session only.
- **SQLite in WebAssembly:** sql.js gives each learner a real, local database without provisioning a server. The MySQL compatibility layer supports the features used by the game, not all of MySQL; SQLite differences and unsupported features are listed above. The engine and WASM file load lazily when a database-backed screen first needs them.
- **Answers are client-side:** reference solutions and answer checks ship with each pack so validation and feedback can run locally. This keeps authoring and practice simple, but learners can inspect those files; the packs are not suitable for confidential answers or high-stakes, cheat-resistant assessment.

## Adding or changing a case

Cases are **content packs**: a `pack.json` (story, tracks, tasks, finale) plus a `database.sql`, in `public/packs/<id>/`. No code changes are needed to rewrite the story, add tasks or change the data.

- **Authoring guide:** [public/packs/README.md](public/packs/README.md), also shown in the app at `/guide` (in the header menu and linked from the case picker)
- **Schema:** [public/packs/pack.schema.json](public/packs/pack.schema.json) — point `$schema` at it for autocomplete in VS Code
- `npm test` validates every pack and runs every reference solution against its database.

To try a pack without adding it to the repo, drop it onto the case picker. Progress is saved per pack.
