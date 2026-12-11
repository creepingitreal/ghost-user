# Writing a content pack

A **content pack** is a self-contained SQL investigation: a database, one or more tracks of tasks, and a finale. Packs are plain JSON + SQL, so you can write a new case, or rewrite the story of an existing one, without touching the app's code.

**Two ways to play a pack:**

- **Built-in:** add a folder to `public/packs/`. It appears on the case picker automatically, because the pack list is generated at build time.
- **Drop it in:** on the case picker, drop `pack.json` + `database.sql`, the pack folder, or a single-file bundle. The app validates it, loads its database and runs every reference solution before you play. You can drop several packs; they last for the browser session, each with its own card.

## Contents

- [Folder layout](#folder-layout)
- [Quick start](#quick-start)
- [pack.json reference](#packjson-reference)
- [Writing tasks](#writing-tasks)
- [How answers are checked](#how-answers-are-checked)
- [How clues work](#how-clues-work)
- [The finale](#the-finale)
- [database.sql](#databasesql)
- [Changing the story of an existing pack](#changing-the-story-of-an-existing-pack)
- [Single-file bundles](#single-file-bundles)
- [Validate a folder from the command line](#validate-a-folder-from-the-command-line)
- [Validation errors](#validation-errors)

## Folder layout

```text
public/packs/
├── README.md            ← this guide
├── pack.schema.json     ← the rules every pack must follow
└── my-case/
    ├── pack.json        ← story, tracks, tasks, finale
    └── database.sql     ← CREATE TABLE + INSERT statements
```

## Quick start

1. Download the two templates: [`pack.json`](../templates/pack.json) and [`database.sql`](../templates/database.sql) (or **Download all** on the guide's Templates page for both in one zip). Together they're a small working case that passes every check. For complete cases, see the examples [`nexus-breach/pack.json`](nexus-breach/pack.json) and [`double-charge/pack.json`](double-charge/pack.json).
2. Set a new `id` (e.g. `"my-case"`). **The id is used in URLs and saved progress — never change it after people start playing.**
3. Replace the tables in `database.sql` with your own data.
4. Write your story, tracks and tasks in `pack.json`. The template's `"$schema"` line makes editors such as VS Code autocomplete fields and underline mistakes as you type.
5. Drop both files on the case picker to try it, or put them in `public/packs/<id>/` to ship it with the app.

## pack.json reference

All text is **plain text**. Use `\n` for line breaks; the app handles all styling (for example, prompts are always shown bold).

| Field                                                   | Required | Description                                                                                                                                                                                                               |
| ------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formatVersion`                                         | ✅       | Pack format version. Currently `1`.                                                                                                                                                                                       |
| `id`                                                    | ✅       | Lowercase slug, e.g. `nexus-breach`. Used in URLs (`/<pack>` for the case's HQ); `guide`, `about` and `how-to-play` are reserved. Never change it after release.                                                          |
| `version`                                               |          | Your content version, e.g. `1.0.0`. Display only — editing text doesn't reset anyone's progress.                                                                                                                          |
| `meta.title` / `meta.description`                       | ✅       | Shown on the case picker.                                                                                                                                                                                                 |
| `meta.author`, `estimatedMinutes`, `difficulty`, `tags` |          | Extra details for the case picker.                                                                                                                                                                                        |
| `database`                                              | ✅       | `{ "file": "database.sql" }` in a folder, or `{ "sql": "…" }` in a single-file bundle.                                                                                                                                    |
| `ui.teaser`                                             | ✅       | One or two sentences on the case picker card.                                                                                                                                                                             |
| `ui.header.eyebrow`                                     | ✅       | Small heading on the HQ screen, e.g. `NEXUS FINANCIAL // IR PORTAL`.                                                                                                                                                      |
| `ui.status.active` / `resolved`                         | ✅       | Status light text before and after the case is solved, e.g. `BREACH ACTIVE` / `CASE RESOLVED`.                                                                                                                            |
| `ui.stats[]`                                            |          | Boxes in the HQ incident strip: `{ label, value, resolvedValue?, tone? }`. `resolvedValue` replaces `value` once the case is solved; `tone` is `"danger"` (red) or `"warning"` (amber). Use as many as you like, or none. |
| `ui.briefing`                                           | ✅       | `{ title, resolvedTitle, body }` — the HQ briefing panel.                                                                                                                                                                 |
| `tracks[]`                                              | ✅       | One or more tracks (see below).                                                                                                                                                                                           |
| `finale`                                                | ✅       | The final question (see [The finale](#the-finale)).                                                                                                                                                                       |

### Tracks

Tracks can be played in any order. Tasks inside a track unlock one after another. The app numbers tracks ("TRACK 01") and picks their colours from their position.

| Field         | Required | Description                                                                               |
| ------------- | -------- | ----------------------------------------------------------------------------------------- |
| `id`          | ✅       | Slug, e.g. `basic`. Used in URLs (`/<pack>/basic/<task>`); `hq` and `final` are reserved. |
| `title`       | ✅       | e.g. `Field Analyst`.                                                                     |
| `level`       | ✅       | Badge text, e.g. `Basic`.                                                                 |
| `description` | ✅       | The track's "Mission briefing".                                                           |
| `skills`      |          | SQL skills practised, shown as chips.                                                     |
| `completion`  | ✅       | `{ title, body }` shown when the track is finished.                                       |
| `tasks`       | ✅       | One or more tasks.                                                                        |

## Writing tasks

```json
{
  "id": "count-shell-accounts",
  "story": "The schema is in front of you. Five tables…",
  "prompt": "How many users are missing at least one critical identity field?",
  "clue": { "word": "HOLLOW", "evidence": "3 accounts have no identity behind them." },
  "hints": [
    "A missing value isn't an empty string — SQL has a special condition to test for it.",
    "You want rows where ANY identity field is missing — think about OR vs AND.",
    "Combine COUNT(*) with WHERE username IS NULL OR email IS NULL OR …"
  ],
  "solution": "SELECT COUNT(*) FROM users WHERE username IS NULL OR email IS NULL OR department IS NULL;",
  "check": { "answer": 3 },
  "answerPlaceholder": "number of accounts",
  "feedback": "Re-examine your WHERE clause — any one field missing, not all of them.",
  "successMessage": "Good work, Analyst. Another piece falls into place."
}
```

| Field               | Required | Description                                                                                                                                                                                                                  |
| ------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | ✅       | Slug, unique across the whole pack. Used in the task's URL and saved progress, so keep it stable.                                                                                                                            |
| `story`             | ✅       | Narrative shown above the editor.                                                                                                                                                                                            |
| `prompt`            | ✅       | The question the learner must answer.                                                                                                                                                                                        |
| `clue.word`         | ✅       | Word awarded when the task is solved.                                                                                                                                                                                        |
| `clue.evidence`     | ✅       | One-line fact added to the **evidence board**, which learners can see throughout the game. If a later question needs this clue, state the concrete value here (an IP, an id, a time). See [How clues work](#how-clues-work). |
| `hints`             | ✅       | 1–3 hints, from a gentle nudge to near-solution. Hints that look like SQL get an "Insert into editor" button automatically.                                                                                                  |
| `solution`          | ✅       | A reference query. Shown on request (the task is then marked _assisted_) and run by the automated tests.                                                                                                                     |
| `check`             | ✅       | How the answer is checked — see below.                                                                                                                                                                                       |
| `answerPlaceholder` |          | Grey text in the empty answer box, e.g. `user_id:count`. **Must not contain the answer.**                                                                                                                                    |
| `feedback`          |          | Shown on a wrong answer. Defaults to a generic message.                                                                                                                                                                      |
| `successMessage`    |          | Shown on a correct answer. Defaults to a generic message.                                                                                                                                                                    |

**Good hints** move from _what to think about_ → _which SQL feature to use_ → _nearly the whole query_.

For advice on writing stories, prompts, clues, hints and data that make a case fun to solve, see [Tips](TIPS.md).

## How clues work

Every task awards a clue: a word plus a one-line **evidence note**, collected on the evidence board.

**Clue references are optional.** A pack where every clue stands alone, even one that states answers directly, is perfectly valid. If you want tasks to build on each other, a question can name an earlier clue by writing its word in square brackets in the `prompt`:

```json
{ "word": "TERMINUS", "evidence": "Attacker IP: 185.220.101.34. Everything internal sits on 10.x." }
…
"prompt": "Before authenticating, the attacker at [TERMINUS] made network contact. What was the very first port they reached out to?"
```

- The reference appears as a chip. Clicking it shows that clue's evidence note, so learners never have to remember earlier answers. If the clue hasn't been found yet (tracks can be played in any order), the chip shows where to find it.
- Any clue referenced in a prompt is automatically flagged **★ Needed later** on the evidence board and when it's solved. Authors don't tag anything.
- Validation only checks references that are there: they must name a real clue, and may not point to a clue found later in the same track. Clues from other tracks are fine.

Recommendations if you use references (the Nexus Breach pack follows these):

- Put the concrete value the solution uses in the referenced clue's evidence note.
- Reference a clue only where the solution actually uses it, and spread dependencies across different clues rather than leaning on one.

**Hints guide the query, not the clues.** Hints teach how to think about the SQL ("you need three filters: the action type, where it came from, a time window"). A `[CLUE]` reference in a hint is a validation error. Use placeholders such as `<the account id>` in a skeleton query.

**Optional: keep stories from giving answers away.** If tasks build on each other, describe earlier findings instead of repeating them ("the account behind the largest extraction" rather than "user 11 keeps appearing"), so learners use the evidence board.

## How answers are checked

```json
"check": { "answer": 210, "accept": [], "caseSensitive": false, "tolerance": 0 }
```

| Learner types | `answer`                           | Passes? | Rule                                            |
| ------------- | ---------------------------------- | ------- | ----------------------------------------------- |
| `8`           | `8`                                | ✅      | Surrounding spaces are ignored                  |
| `8.0`         | `8`                                | ✅      | Numbers compare by value                        |
| `436,200`     | `436200`                           | ✅      | Thousands separators are ignored                |
| `data_exfil`  | `"DATA_EXFIL"`                     | ✅      | Case-insensitive unless `"caseSensitive": true` |
| `4 : 3`       | `"4:3"`                            | ✅      | Spaces around `:` `,` `/` `-` are ignored       |
| `12.35`       | `12.3456` with `"tolerance": 0.01` | ✅      | `tolerance` allows a small numeric difference   |
| `210000`      | `210` (the prompt asks for MB)     | ❌      | No unit conversion — ask for the unit you want  |

- `answer` may be a number (`3`) or text (`"4:3"`).
- `accept` lists genuine alternatives (e.g. two valid spellings).
- `tolerance` only applies to numeric answers.

### The query result must show the answer

Learners should find answers with SQL, not guess them. So when a learner submits a correct answer, the app also checks the result of their last query run. The answer counts as shown when:

- a cell equals it (same rules as above: case, number formats, `tolerance`), or
- a text cell contains it as a whole word or number (`Deleted 44 entries` shows `44`), or
- for whole numbers, a result has that many rows (`DESCRIBE users` returning 8 rows shows `8`).

If the result doesn't show it, the learner is told so and can **run a query** or **continue**. A correct answer always lets them through: this is a nudge, not a block.

When the answer is worked out _from_ the result rather than shown in it, say what the result should show with `resultContains`:

```json
"check": { "answer": "4:3", "resultContains": [4, 3] }
```

| `resultContains` | The result must show                                                   |
| ---------------- | ---------------------------------------------------------------------- |
| _(left out)_     | the `answer`, or one of `accept`                                       |
| `[4, 3]`         | every listed value (e.g. user 4 with 3 attempts, for the answer `4:3`) |
| `[210000]`       | `210000` (e.g. kilobytes, when the prompt asks for `210` MB)           |
| `false`          | nothing: the result check is skipped                                   |

Your pack is checked when it loads: every `solution` is run and its result must show what `check` expects, so a wrong `resultContains` is caught before anyone plays.

## The finale

Every pack ends with a finale that unlocks once **all** tracks are complete. It's a real SQL task: the answer must be found by querying, never simply read off an earlier screen. Use the evidence board to give learners the facts they'll need to combine.

The finale has the same fields as a task, except `clue`, plus:

| Field      | Required | Description                                                                                                     |
| ---------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `requires` | ✅       | Currently always `"all"`.                                                                                       |
| `victory`  | ✅       | `{ eyebrow, title, message }` for the victory screen, e.g. `CASE CLOSED // NX-2024-0603`, `INSIDER IDENTIFIED`. |

## database.sql

Packs run on **SQLite** (in the browser) behind a MySQL compatibility layer, so learners write MySQL. When writing `database.sql`:

- Use SQLite-compatible types: `INTEGER`, `REAL`, `TEXT`. MySQL types like `VARCHAR(100)` also work.
- Text columns automatically compare case-insensitively, like MySQL.
- Store decimal data as `REAL`. Integer division follows SQLite (`5/2 = 2`).
- Dates are text in `YYYY-MM-DD HH:MM:SS` format; MySQL date functions (`YEAR()`, `DATE_FORMAT()`, `DATEDIFF()` …) understand it.
- The database is read-only for learners, so tasks can only ask for `SELECT`-style queries.
- Comments (`--`, `#`, `/* */`) are fine.

See the main README's _Supported MySQL features_ section for the full list.

## Changing the story of an existing pack

You can rewrite a pack's narrative without breaking it:

- **Safe to edit freely:** `meta`, everything under `ui`, track `title` / `description` / `completion`, and a task's `story`, `prompt`, `clue`, `hints`, `feedback`, `successMessage`, `answerPlaceholder`.
- **Keep stable:** the pack `id`, track `id`s and task `id`s — saved progress refers to them.
- **Change together:** if you edit `database.sql`, re-check every task's `solution` and `check.answer`. If you change a question, update its `solution`, `check`, `hints` and evidence note so they still agree.
- Bump `version` so players can tell content has changed.

## Single-file bundles

To share a pack as one file, inline the SQL instead of referencing a file:

```json
"database": { "sql": "CREATE TABLE users (id INTEGER, name TEXT);\nINSERT INTO users VALUES (1, 'ann');" }
```

Bundles are limited to 5 MB. You rarely need to build one by hand: the app also accepts `pack.json` + `database.sql` dropped together. To start from a built-in pack, use **Download all** on the guide's Example packs page.

A dropped pack with the same `id` as a built-in pack replaces it for the session and shares its saved progress. This is handy for testing story edits. Give the pack a new `id` to keep progress separate.

## Validate a folder from the command line

From the repository root, run:

```sh
npm run pack:validate -- ./path/to/pack-folder
```

The command checks the pack schema and authoring rules, loads the database, and runs every task and finale solution. It exits with an error if any check fails.

## Validation errors

Invalid packs are rejected with every problem listed at once, pointing at the exact place:

```text
tracks[0] (basic) › tasks[2] (count-shell-accounts): missing required field "solution"
tracks[0] (basic) › tasks[2] (count-shell-accounts): unknown field "hint" — did you mean "hints"?
tracks[0] (basic) › tasks[2] (count-shell-accounts) › hints: must have 1–3 items (has 4)
finale › answerPlaceholder: must not reveal the answer ("ann")
tracks[1] (advanced) › tasks[6] (count-erased-entries) › clue › evidence: references unknown clue [ORIGN]
database: use exactly one of "file" or "sql"
```

Unknown fields are always errors, so typos never fail silently.
