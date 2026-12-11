# Ghost User — Improvement Checklist

Prioritised list of changes to turn Ghost User into a portfolio-ready, extensible SQL practice platform.
Work top to bottom. Each item lists the files involved and a "done when" so it can be picked up and verified independently.
When a section is finished, move it under **Completed** at the bottom.

**Suggested order:** P1 + P2 together (the pack format and engine shape each other) → write P3 tests alongside, not after.

---

## P6 — Authoring & presentation

- [x] `npm run pack:validate -- <dir>` — schema and authoring-rule checks, database load, and execution/result checks for every task and finale solution; documented in the authoring guide and covered by CLI tests.
- [x] Authoring guide with a worked example pack.
  - [x] Guide at `/guide`: GUIDE / TIPS / PACKS buttons under the title; the side menu shows the chosen section. GUIDE renders [README.md](../public/packs/README.md) (contents, copyable wrapped code, back-to-top); TIPS renders [TIPS.md](../public/packs/TIPS.md) one tip per page (`/guide/tips/<tip>`); PACKS shows Templates (`public/templates/`, tested to pass every pack check) and the Example packs, each with file tabs, copy / download and Download all (zip).
  - [x] Worked example pack: The Nexus Breach and The Double Charge, shown under _Example packs_.
- [ ] Optional in-app pack builder.
- [x] README architecture diagram showing built-in and dropped packs through checks and into the active engine and stores, plus a "Decisions & trade-offs" section on client-only hosting, the WASM engine and client-side answers.
- [ ] Use small, focused commits with descriptive messages and PRs from now on.

---

# Completed

## ✅ P5 — Learner experience (complete)

- [x] Consistent page shell: one scanline overlay and CRT corner frame on every page, with a centered-width logo/menu header everywhere except the victory splash. Logo left, ABOUT / GUIDE / HOW TO PLAY and the accessible, persistent theme switch on the right; the menu wraps beside the logo on narrow screens. The case screen, task screens, Final Debrief and the three menu pages share one top bar (PageBar) with matching labels; every back control says ◂ Back. Menu pages return to the page they were opened from (or the case picker when opened directly). Browser coverage: [site-shell.spec.js](../e2e/site-shell.spec.js).
- [x] Scroll only when content overflows. The shared app shell sets the viewport minimum height once, including the header; pages below it grow with their content. The case screen's track buttons and footer stay reachable on short laptop windows without adding a blank scroll area on taller screens. Browser coverage: [layout.spec.js](../e2e/layout.spec.js).
- [x] About (`/about`) explains what Ghost User is, who it's for, creating cases, privacy, SQL support, limitations and credits. The instructions live only at `/how-to-play`, linked from the shared menu rather than again from the case screen; `/about#how-to-play` redirects there. Both are mobile-friendly, and both ids are reserved. Browser tests: [about.spec.js](../e2e/about.spec.js).
- [x] Mobile gameplay polish: scrollable case briefing, unsquished progress nodes, full-width story header, and matching Clear / Run Query button widths. Back controls use a shared style, and tasks and the Final Debrief share the solution panel.
- [x] CodeMirror 6 SQL editor with highlighting and schema-aware autocomplete. Lean setup (no gutters) themed from the app's colours; suggestions as you type: the case's tables, the columns of tables in the query, keywords and the supported MySQL functions. Tab accepts a suggestion, otherwise moves focus; Ctrl/Cmd+Enter runs. A **Smart SQL editor** checkbox on the case screen (and a small one beside each editor) switches to the plain text box, remembered in the browser, on by default; CodeMirror (≈122 KB gzipped) is downloaded only while it's on. Browser tests play one case with each editor.
- [x] Schema panel generated from the active pack. A table list rather than an ER diagram (quick to scan, works on phones), replacing **Show Database Schema** on task screens and added to the finale. Each column shows its type, `PK`, and a likely join guessed only from `x_id` names (`user_id` → `users.id`); other matches such as shared IP columns are left for the player. Clicking a name inserts it at the cursor in either editor.
- [x] End-of-track summary: time, attempts, hints used, assisted tasks, shareable result. The track-complete screen shows that track's results per task; the victory screen shows the whole case (each track plus the finale). Attempts (every answer submitted until right) are now saved per task and for the finale, kept across visits, cleared by resets (saved progress version 3). Totals from older saves show a "+" with a note. SHARE RESULT copies a spoiler-free line (the share sheet on touch devices).
- [x] Accessibility:
  - [x] Keyboard navigation across the case picker, gameplay, guide, About and dialogs, using native Tab / Shift+Tab, Enter and Space rather than new shortcuts. Focus is visibly indicated; the task roadmap and mission briefing are keyboard-operable controls.
  - [x] Labelled reset and leave-task dialogs trap focus, start on the safe action, restore focus when closed, and use consistent Escape/backdrop dismissal. Clue evidence popovers are labelled non-modal disclosures; Escape closes them and returns focus.
  - [x] Respect `prefers-reduced-motion` for the matrix animation in [FinalView.vue](../src/views/FinalView.vue): hide the decorative canvas and stop its animation loop, including when the preference changes while the victory screen is open.
  - [x] Colour contrast meets WCAG AA for normal text and meaningful control boundaries in both themes. Browser checks cover seven representative routes, expanded mission and assistance states, the reset dialog, finale and victory, including interactive borders and assistance panels. Low-contrast dark muted/status labels and interactive boundaries were corrected while decorative separators remain subdued.
  - [x] Correct light-theme text, control, border and surface colours while retaining the green/amber identity. Small text uses solid, contrast-safe colours; meaningful control boundaries are stronger without making decorative separators heavy. The page background is light, including the viewport beyond the centered content; the matrix effect and corner frames use the theme's dark green, and scanlines are subtle. Basic/intermediate track badges, acquired clues and hint/solution panels use stronger type, borders and tinted backgrounds; the confirmation modal has an opaque light surface. Browser checks measure WCAG AA text and boundary contrast in representative routes and states.

---

## ✅ P4 — Code quality (complete)

- [x] Migrate to TypeScript (or add JSDoc types for Pack / Task / Progress models). Full migration of `src/` (tests included), `strict: true`; `e2e/`, `vite-plugins/` and configs stay JS.
  - [x] Tooling: `typescript`, `vue-tsc`, `@vue/eslint-config-typescript`; `npm run typecheck` in CI.
  - [x] Shared model types ([types.ts](../src/packs/types.ts)) + `packs/`.
  - [x] `engine/`.
  - [x] `stores/`.
  - [x] Router, guide, composables, `main`.
  - [x] Components and views (`<script setup lang="ts">`, typed props and emits); `allowJs` and JS script support in ESLint removed.
- [x] Add ESLint + Prettier with `lint` and `format` scripts in [package.json](../package.json).
  - [x] ESLint (`npm run lint`, recommended JS + Vue rules; layout rules left to Prettier).
  - [x] Prettier (`npm run format`, `npm run format:check`; 2-space, 120 wide, no semicolons, single quotes) with `eslint-config-prettier` so ESLint leaves layout alone.
- [x] Clean up [progressStore.ts](../src/stores/progressStore.ts):
  - [x] Single versioned storage key with a migration path: a `version` in each save (same key); older saves are upgraded on load (`upgrade()`).
  - [x] Hint usage: `hintsUsed` saved per task; `assisted` now means the solution was shown. The finale's result is saved the same way.
  - [x] Per-task solve times: `timeMs` saved with each solve and the finale's result; time on unsolved tasks kept across visits (saved progress version 2).
  - [x] One reset path: every reset goes through the store and ends in `reopenCase()` (RefreshModal is long gone).
- [x] Fix [timerStore.ts](../src/stores/timerStore.ts): pause on leaving a task, scope per track, persist time on solve. Counts active time only (task open, tab visible); the header shows the track's total; the finale is timed without a clock.
- [x] Replace sound name strings with a typed enum. Done by the TypeScript migration: `play()` accepts only real sound names (`SoundName`, derived from the sounds), so a misspelled name fails the type check.
- [x] Bump `version` from `0.0.0` and start a `CHANGELOG.md`: version 1.0.0; [CHANGELOG.md](../CHANGELOG.md) in Keep a Changelog style, one version per milestone (the original game 0.1.0, P0 fixes 0.1.1, P1 0.2.0, P1 continued 0.3.0, P2 0.4.0, P3 0.5.0, P4 1.0.0), each tagged.

---

## ✅ P3 — Testing & CI (complete)

- [x] Add Vitest; unit-test the statement splitter, validators, progress store, and router guards.
- [x] Add a **pack test**: run every solution against its seed and assert the expected answer.
- [x] Add one Playwright E2E test completing a full track (plays every track and the finale of every shipped case; loads a custom pack by button and drag-and-drop, plays it, and checks broken packs are refused).
- [x] Add a GitHub Actions workflow: lint → test → build → deploy to Pages.
- [x] Stop committing build output to `docs/` manually — deploy the build artifact from CI.

---

## ✅ P2 — Engine & correctness (complete)

- [x] **SQLite WASM (sql.js) + MySQL compatibility layer** (keep MySQL dialect) — [sqlEngine.ts](../src/engine/sqlEngine.ts), [mysqlCompat.ts](../src/engine/mysqlCompat.ts), with Vitest tests.
- [x] Derive `SHOW TABLES` / `DESCRIBE` output from the engine, not hardcoded strings.
- [x] Enforce read-only: writes rejected by the compat layer and by SQLite `PRAGMA query_only`.
- [x] Display all result sets for multi-statement queries: the engine returns one result set per statement, and each gets its own captioned table.
- [x] Keep column headers on empty results — [ResultsTable.vue](../src/components/ResultsTable.vue); distinguish "0 rows" from errors. An empty result keeps its headers and says "Empty set"; errors stay in the error panel.
- [x] Make `splitStatements` ignore `;` inside `--`, `#` and `/* */` comments (now in [mysqlCompat.ts](../src/engine/mysqlCompat.ts)).

## ✅ P1 — Core architecture (complete)

- [x] **Define a content pack format**
  - JSON + JSON Schema ([pack.schema.json](../public/packs/pack.schema.json)): `meta`, `database.sql`, `ui`, `tracks[]`, `tasks[]`, `finale`; validator in [validatePack.ts](../src/packs/validatePack.ts); guide in [public/packs/README.md](../public/packs/README.md).
  - Done when: a schema file exists and an invalid pack produces readable validation errors.

- [x] **Migrate "Ghost User" into the first pack** → [public/packs/nexus-breach/](../public/packs/nexus-breach/) ("The Nexus Breach")
  - The pack's `database.sql` is the single source of truth; the old `public/db/ghost-user-db.sql` is gone.
  - Finale reworked into a real SQL deduction (insider twist); clues carry evidence notes with `[CLUE]` references; 3 progressive hints per task.

- [x] **Pack loader**
  - Built-in packs listed from `public/packs/*` (index generated at build); case picker; drag-and-drop of pack.json + database.sql, a folder, or a single-file bundle; validated, database loaded and every solution run before play; download as single file; progress saved per pack (legacy progress migrated).

- [x] **Generic routing & counts**
  - Clean URLs `/:pack/hq`, `/:pack/:track/:task` (task slugs), `/:pack/final[/:track]`; legacy `#/…` links redirect; `404.html` fallback for GitHub Pages.
  - Hardcoded counts and the finale answer removed — everything derives from the pack; progress keyed by pack and task slug.

- [x] **Declarative validators**
  - Inline `validate()` functions replaced by a declarative `check` (`answer`, `accept`, `caseSensitive`, `tolerance`); the schema rejects code-like fields. Result-based rules (`resultContains`, `resultMatches`, `mustUse`) come with the next item.
  - Done when: tasks contain no executable code.

- [x] **Validate the learner's query result, not just the typed answer**
  - A correct answer is also checked against the learner's last query result (a cell, a word or number inside text, or the row count). If it isn't shown, they're nudged to run a query or continue. `check.resultContains` lists values for answers worked out from the result, or `false` to skip the check. Every pack's solutions must satisfy their own check when the pack loads.
  - Strict result diffing (`resultMatches`) and `mustUse` were dropped: they reject valid alternative queries.
  - Done when: entering the correct answer without running a matching query doesn't pass silently.

- [x] **Ship a second pack** (e.g. e-commerce orders) to prove pluggability.
  - `double-charge` (The Double Charge): a customer-support story at an energy supplier, 2 tracks × 4 tasks plus a finale. Uses clue references, `resultContains` and `tolerance`. The guide's PACKS menu lists every example pack under _Example packs_.

## ✅ P0 — Broken behaviour & first impressions (complete)

- [x] **Remove committed junk**
  - Delete `.vite/` and `styling-solution-dd.patch`; add `.vite/` to [.gitignore](../.gitignore).
  - Done when: `git ls-files | grep -E '^\.vite|\.patch$'` returns nothing.

- [x] **Rewrite README** _(gameplay GIF still to record — placeholder in README)_
  - Replace Vite boilerplate in [README.md](../README.md) with: problem statement, live demo link, GIF, tech stack, setup, how to add assignments.
  - Done when: a new visitor can understand, run, and extend the project from the README alone.

- [x] **Fix sound name mismatches**
  - [TaskView.vue](../src/views/TaskView.vue) calls `play('run')` → should be `runQuery`.
  - [FinalView.vue](../src/views/FinalView.vue) calls `play('victory')` → add a `victory` sound in [soundStore.ts](../src/stores/soundStore.ts).
  - Delete unused [useSound.js](../src/composables/useSound.js).
  - Done when: every `soundStore.play(name)` call maps to an entry in `sounds`.

- [x] **Fix or remove RefreshModal** → replaced by reusable [ConfirmModal.vue](../src/components/ConfirmModal.vue)
  - [x] Removed `beforeunload` prompt (fired on every page).
  - [x] Removed dead popstate handler (checked for non-existent `/task/` / `/puzzle/` routes).
  - [x] Removed misleading "reload erases progress" copy.
  - [x] Reset buttons (task 🔁, HQ "Clear & restart") use the themed "Are you sure you want to reset progress?" modal instead of native `confirm()`.
  - [x] HQ "Start new session" clears all progress; status indicator returns to blinking "BREACH ACTIVE".
  - [x] Resetting the Advanced track also clears the solved-case flag.

- [x] **Guard the final route**
  - Add a check in [router/index.js](../src/router/index.js) so `/final/advanced` requires the Advanced track complete (and `/final/basic` requires Basic).
  - Done when: visiting `/#/final` on fresh progress redirects to HQ.

- [x] **Validate task ids**
  - Unknown ids (e.g. `/basic/6`) silently render task 1; large ids redirect step-by-step.
  - Done when: out-of-range ids redirect once to the first unsolved task.

- [x] **Fix Advanced task 10** — [advanced.js](../src/validators/advanced.js)
  - [x] Solution uses `GROUP BY u.username`, merging NULL-username users 4 and 15 → group by `u.id`.
  - [x] "Divide bytes by 1,000 → MB" is wrong — `amount` is effectively KB (matches `network_events.bytes_sent` ÷ 1,000); wording now says KB → MB.
  - Done when: solution output has one row per hostile account and the units are correct.

- [x] **Fix data/narrative inconsistencies**
  - [x] Basic 3 says "not money — records", Basic 4 opens with "$436,200" — now consistently kilobytes of data.
  - [x] User 15 `PRIV_ESCALATION` moved to 02:13:45, after its `LOGIN` (02:13:40).
  - [x] Advanced 6 solution now uses `COUNT(*)`.
  - [x] Stale `GHOST_PROTOCOL` comment corrected to `GHOST`.

- [x] **Remove dead code**
  - Removed unrouted `LeaderBoardView.vue` and `Banner.vue`, empty `onMounted` in HomeView, route named `'/'` (now `splash`), "Full replacement" comment.
  - Removed unused store methods (`markHintUsed`, `isHintUsed`, `getSolveTime`) and unused sounds (`keypress`, `clueUnlock`).
