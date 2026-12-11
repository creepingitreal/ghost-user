# Changelog

All notable changes to Ghost User are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Expanded WCAG AA browser checks for visible text and interactive boundaries on representative routes and states in both themes.
- A `pack:validate` command that checks a pack directory and runs every task and finale solution.
- A README architecture diagram and a **Decisions & trade-offs** section covering client-only hosting, SQLite in WebAssembly and browser-visible answers.
- A recorded gameplay GIF in the README, showing the case picker, SQL investigation, query results, and clue progression.
- A schema panel on task screens and the finale (**Show Database Schema**): every table and column with its type, primary keys, and likely joins guessed only from `x_id` names (`user_id` → `users.id`). Clicking a table or column name adds it to the query at the cursor, in either editor.
- A smart SQL editor (CodeMirror 6) on task screens and the finale: SQL colouring, and suggestions as you type from the case's own tables and columns, SQL keywords and the supported MySQL functions. Tab accepts a suggestion; Ctrl+Enter (Cmd+Enter on a Mac) runs.
- A **Smart SQL editor** checkbox on the case screen, and beside each editor, to switch to a plain text box instead. On by default and remembered in this browser; with it off, the editor isn't downloaded.
- Results summaries: the track-complete screen shows time, attempts, hints and assisted for each task, and the victory screen shows them for every track and the finale. **SHARE RESULT** copies a spoiler-free line to paste anywhere (the share sheet on phones).
- Saved progress records attempts: every answer submitted until the right one, kept across visits until the task is solved, and cleared by resets (saved progress version 3). Saves from before show "—" and totals show a "+".
- An About page (`/about`): what Ghost User is, who it's for, making your own case, privacy, which SQL, limitations and credits. The shared menu links to a separate How to play page (`/how-to-play`) with the gameplay instructions; Guide is for writing cases.

### Changed

- The accessible, persistent light/dark theme switch is now in the shared header on every regular page.
- Light-theme text, controls, borders and surfaces use contrast-safe colours while retaining the green/amber identity. The page background and matrix effect adapt to light mode, the corner frames and matrix glyphs use dark green, scanlines are softened, and the confirmation modal uses a solid light surface.
- Dark-theme muted and status text now meet WCAG AA; meaningful control, assistance-panel and dialog boundaries use stronger contrast while decorative separators stay subdued.
- Basic/intermediate track indicators, acquired clues, and hint/solution panels have stronger light-mode font weights, borders, and tinted backgrounds.
- A centered-width header holds the logo on the left and ABOUT / GUIDE / HOW TO PLAY on the right. The victory splash hides the header, but the scanline overlay stays on every screen. The case screen, task screens, Final Debrief and menu pages share one top bar: Back on the left, page label or status on the right, in exactly the same spot on every page. The scanline overlay adds a faint green line, so it shows on the dark background of every screen, not only over text.
- About, How to play and all Guide views fit narrow phones: long text wraps, file tabs and copy/download controls wrap, and wide reference tables scroll within their own panel.
- The case picker's CRT corner brackets now frame every screen, including the victory splash.
- Back links and buttons share the same style. About, Guide and How to play use matching page labels, and their Back returns to the page you opened them from (skipping other menu pages, so it never loops), or the case picker if opened directly. Every back control is labelled ◂ Back; task and Final Debrief go to the case, and the case screen to the case picker. The Final Debrief uses the same Show Solution control as the tasks.
- Keyboard navigation throughout the app uses native controls and browser keys; focused controls have a visible indicator.
- Reset and leave-task dialogs announce their purpose, keep keyboard focus inside, and return focus when closed. Escape and backdrop clicks cancel resets or keep the learner on the task; clue evidence remains a labelled, non-modal disclosure.
- The victory screen hides its decorative matrix animation when reduced motion is preferred, and responds if the system preference changes while it is open.
- **Show Database Schema** on task screens opens the schema panel instead of a row of `DESCRIBE` shortcuts that replaced the query.
- The victory screen shows the case's total TIME, and ATTEMPTS is now the saved total for the whole case (it counted only the finale, on that visit).
- `about` and `how-to-play` are reserved pack ids, like `guide`.
- The case picker shows cases two per row (one per row on phones) and sits centred on the screen, fitting a 1280×720 laptop without scrolling. The "load your own case" button sits beside its text, and the repeated footer line is gone.

### Fixed

- Pages no longer add a full viewport of height below the shared header, so they scroll only when the content needs more room.

- "Reset progress to here" now also clears the saved time on unsolved tasks in a track with nothing solved yet.
- The victory screen opens at the top and scrolls on short screens instead of cutting off.
- The case screen scrolls on short laptop windows instead of cutting off the track buttons and the Final Debrief note.
- On phones, the case briefing scrolls, progress numbers keep their circles, and the collapsed task briefing fills its panel. Clear and Run Query stack at equal widths.

## [1.0.0] - 2026-12-02

Code quality: the app is now strict TypeScript, consistently formatted, and saves richer progress.

### Added

- Prettier formatting (`npm run format`, `npm run format:check`), with ESLint leaving layout to it.
- A strict TypeScript type check (`npm run typecheck`), run in CI.
- Saved progress records how each task and the finale were solved: hints opened, whether the solution was shown, and active time spent.
- `.git-blame-ignore-revs`, so `git blame` skips the repo-wide reformat.

### Changed

- All of `src/`, tests included, is now strict TypeScript, with shared `Pack`, `Track` and `Task` types and typed component props and events.
- Saved progress carries a version number (now 2), and older saves are upgraded when loaded.
- "Assisted" now means the solution was shown; hints are counted separately.
- The timer counts only active time (task open and tab visible), separately for each track. The task header shows the track's total, time on an unsolved task survives leaving and reloading, and resets clear only the cleared tasks' times. The finale is timed without a clock.
- Replaying a solved finale keeps its first result.

### Fixed

- The task screen's hint counter showed one less than the hint open.
- The timer kept running after leaving a task, was shared by every track and was lost on reload.

## [0.5.0] - 2026-11-30

Testing and CI: every push is checked, and the live site deploys from CI.

### Added

- ESLint with the recommended JavaScript and Vue rules (`npm run lint`).
- A GitHub Actions pipeline: lint, unit tests and build on every push and pull request, deploying to GitHub Pages from `master`.
- Playwright browser tests that play every track and finale of both cases against the production build, and test loading your own pack. Deploys wait for them.
- A "Play in your browser" link in the README.

### Changed

- Builds go to `dist/` and are deployed by CI instead of being committed.

## [0.4.0] - 2026-11-30

A second case, and navigation and results fixes.

### Added

- "The Double Charge", a second built-in case in a new genre, and an _Example packs_ section in the guide.
- The case picker's button shows each case's status (not started, in progress, solved).

### Changed

- Leaving a task never clears progress, and only asks first when something has been typed.
- Each case has its own home page, and links back name the case instead of "HQ".
- Every statement in a query shows its own result, and empty results keep their column headers.

### Fixed

- The progress bar now fills to the next task to solve.
- Timestamps copied from a result are accepted as answers.

## [0.3.0] - 2026-11-30

Fairer marking and an authoring guide.

### Added

- A check that the learner's query result shows the answer, as a nudge rather than a gate; packs can name the value a result must contain (`check.resultContains`).
- An in-app authoring guide at `/guide`, with templates, an example pack and tips.

### Security

- Packs can't contain executable validators; answers are checked by declarative rules only.

## [0.2.0] - 2026-11-30

The content-pack platform: anyone can add a case, or drop one into the browser.

### Added

- Content packs: a case is a folder with `pack.json` and `database.sql`, checked against a JSON Schema with readable errors.
- A case picker and a drag-and-drop loader for your own packs (a folder, its files or a single-file bundle), fully checked before play, with progress kept per pack.
- Clean URLs with pack and task slugs, and a "Case file not found" screen.
- A reworked finale: a real SQL deduction built from the evidence board, with clue chips and its own SQL editor.
- Three hints per task, and questions that point to the earlier clues their solutions need.
- "View task" and "Reset progress to here" on solved progress-bar nodes.
- Unit tests (Vitest), including a test that validates and plays every built-in pack.

### Changed

- Queries run on real SQLite (sql.js) with a MySQL compatibility layer, replacing AlaSQL.
- Every screen is driven by the active pack: any number of tracks and tasks.

## [0.1.1] - 2026-11-30

The original game, reviewed and fixed.

### Added

- A README with an overview, setup and a task authoring guide.

### Changed

- The reload modal became a reusable reset confirmation.

### Fixed

- Two sound effects that never played.
- The final screen could be opened directly, before finishing the tracks.
- Unknown task URLs showed Task 1 under the wrong address, and locked tasks redirected one step at a time.
- Advanced task 10's solution, units, the story's timeline and other narrative inconsistencies.

### Removed

- Committed build caches, a stray patch file and dead code.

## [0.1.0] - 2026-03-16

The original game.

### Added

- Ghost User: a browser-based SQL forensics game with a Basic track (5 tasks), an Advanced track (10 tasks) and a final question, light and dark themes, sounds, hints, a timer and mobile styling.

[Unreleased]: https://github.com/creepingitreal/ghost-user/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/creepingitreal/ghost-user/compare/v0.5.0...v1.0.0
[0.5.0]: https://github.com/creepingitreal/ghost-user/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/creepingitreal/ghost-user/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/creepingitreal/ghost-user/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/creepingitreal/ghost-user/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/creepingitreal/ghost-user/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/creepingitreal/ghost-user/releases/tag/v0.1.0
