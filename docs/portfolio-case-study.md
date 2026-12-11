# Ghost User: turning a SQL refresher into a playable app

> A personal-development target became a browser game, a reusable learning platform and a practical way to explore AI-assisted development.

## Snapshot

- **Role:** Developer and product owner. I made the product and technical decisions, reviewed changes and approved the work.
- **AI workflow:** An AI coding agent helped implement the project iteratively; it did not decide what to build.
- **Stack:** Vue 3, TypeScript, Pinia, Vue Router, Vite, SQLite in WebAssembly (`sql.js`), a MySQL compatibility layer, CodeMirror 6, Ajv, Vitest, Playwright and GitHub Actions.
- **Outcome:** A live SQL learning game with two built-in cases and a format for loading new cases and datasets.
- **Try it:** [Ghost User](https://creepingitreal.github.io/ghost-user/)

## The challenge

As part of our quarterly personal-development targets, I was assigned a SQL refresher. Once I completed it, I was expected to present to the team to demonstrate what I had learned.

Those presentations were meant to be informal, but people often did not engage with them. I was bored of presenting slides, so I asked a more useful question: what if the team could try the SQL instead?

I built **Ghost User**, a browser-based forensic investigation game. Players query a fictional bank's data to uncover clues and solve a breach. It let me demonstrate the refresher by making SQL something people could use, not just hear about. It also gave me a real project for exploring AI as an agentic coding assistant, at a time when our company was beginning a major shift in how we developed software.

The first version had a bigger engineering problem: the cases were hard-coded, the data schema was repeated in several places, and most tasks checked the answer typed into a box rather than the result of a query. There were no tests. Adding a new case or dataset was not a supported workflow.

## The solution

I turned the game into a small, extensible platform:

- **SQL runs in the browser.** `sql.js` runs SQLite through WebAssembly, with a compatibility layer for the MySQL-style SQL used in the lessons. There is no application backend.
- **Cases are data, not app code.** A pack contains its story, tracks, tasks, clues, reference solutions and database. The app validates a pack and runs its reference solutions before letting someone play it.
- **Authors can get started.** An in-app guide, starter templates, an example pack and a command-line validator explain and check the format. Players can also load their own packs in the browser.
- **The app supports real practice.** Learners can inspect the schema, use an optional SQL editor with suggestions, track progress and review their results.

The second built-in case was an important test of the format: it used a different story and dataset, so the platform had to work beyond the case it was originally designed around.

## How I used the AI coding agent

I started with a senior-engineer review, not a request for code. I asked the agent to understand how the project worked, identify what was broken and suggest portfolio improvements - but to report findings before fixing anything. Running the reference solutions against the real database exposed the core flaw: a player could type `210` without running a query and still solve a task. It also showed that `DROP TABLE` could break the rest of a session.

I turned the findings into a checklist, ordered by priority, with a “done when” check for each item. I then worked through one item at a time. The agent explained each change and its verification; I chose whether to commit, revise or continue. I moved the work onto a separate branch so `master` stayed clean.

I kept the decisions. When the agent offered three fixes for a broken reload warning, I proposed a different design: use the modal to confirm progress resets and add a “Start new session” option. For the SQL engine, I questioned the trade-offs between AlaSQL, SQLite with a compatibility layer and a real MySQL server before choosing SQLite: it kept the app free and serverless while supporting the MySQL-style queries I wanted learners to write. Later, I shaped answer checking into a nudge to run a query, not a blocker for a correct answer.

I asked for evidence rather than accepting “done”: rerun solutions after data changes, check the data with SQL, exercise reset and route behavior in the browser, and build the production app. I also watched for side effects. When Vite's output folder overlapped with the docs, the agent built to a temporary folder until moving the build became a planned task. When a lockfile change came from outside the session, it flagged it instead of undoing someone else's work.

Written handoffs carried decisions, environment gotchas and open questions into the next session. In later sessions, I added another working rule: if I answered a question with a question, the agent needed to answer me before acting—not guess and start building. When the agent recommended JSDoc instead of a full TypeScript migration, I chose TypeScript because stronger checking mattered for the portfolio project.

## Engineering highlights

- Replaced the original SQL engine with SQLite compiled to WebAssembly and tested the MySQL compatibility behavior.
- Built a JSON-based pack format, browser loader, authoring templates and validator. Pack checks run every task and finale solution against its database.
- Migrated the app and its tests to strict TypeScript in small, reviewable steps.
- Added saved progress with versioned upgrades, solve summaries and active-time tracking.
- Added keyboard navigation, visible focus, reduced-motion support and contrast checks across themes.
- Set up continuous integration to lint, type-check, test and build changes; deployment waits for the browser checks to pass.

## Results

The team presentation got strong engagement. Feedback focused on the tracks, reusability, the SQL editor, the SQL package and accessibility. I did not collect a numeric audience or satisfaction measure, so I am treating that as qualitative feedback rather than claiming a user-growth metric.

The engineering results are measurable:

- **0 to 353 unit tests** and **43 Chromium browser tests** in the documented validation run. Pack-validator integration tests were added later; the log does not give a new combined total.
- **611 lint findings to 0** before the CI pipeline was introduced.
- The full application in `src/` moved to strict TypeScript, with type-checking added to CI.
- The original single-case game became a platform with two built-in cases, validated custom packs and reusable datasets.

## What I learned

AI made implementation faster, but the quality of the result depended on the process around it. Small reviewable changes, explicit decisions, persistent handoffs and tests that prove they can fail kept the work understandable and under my control.

The project also taught me to test the whole journey, not just isolated logic. Unit tests passed while an early browser walkthrough found that the finale had no editor after the last task. Watching someone move through the app caught issues that a green test suite could not.

I kept the technical limits visible too. The engine is SQLite with MySQL compatibility—not a full MySQL server—and a runaway query can still freeze the page. Cross-browser and assistive-technology testing is not exhaustive. Moving queries to a Web Worker and broadening accessibility verification are clear next steps.
