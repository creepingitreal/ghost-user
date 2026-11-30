# Writing a content pack

A **content pack** is a self-contained SQL investigation: a database, one or more tracks of tasks, and a finale. Packs are plain JSON + SQL, so you can write a new case, or rewrite the story of an existing one, without touching the app's code.

> **Status:** this guide describes the pack format. The in-app loader (built-in packs and drag-and-drop) is being built next; until then packs are checked by the validator and tests.

## Contents

- [Folder layout](#folder-layout)
- [Quick start](#quick-start)
- [pack.json reference](#packjson-reference)
- [Writing tasks](#writing-tasks)
- [How answers are checked](#how-answers-are-checked)
- [Linking evidence with [CLUE] references](#linking-evidence-with-clue-references)
- [The finale](#the-finale)
- [database.sql](#databasesql)
- [Changing the story of an existing pack](#changing-the-story-of-an-existing-pack)
- [Single-file bundles](#single-file-bundles)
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

1. Copy [`src/packs/fixtures/minimal-pack.json`](../../src/packs/fixtures/minimal-pack.json) to `public/packs/my-case/pack.json`. It's the smallest valid pack. For a full example, see [`nexus-breach/pack.json`](nexus-breach/pack.json).
2. Set a new `id` (e.g. `"my-case"`). **The id is used in URLs and saved progress — never change it after people start playing.**
3. Point `$schema` at the schema so VS Code autocompletes fields and underlines mistakes as you type:
   ```json
   "$schema": "../pack.schema.json"
   ```
4. Move the SQL into `database.sql` and replace `"database": { "sql": "…" }` with `"database": { "file": "database.sql" }`.
5. Write your story, tracks and tasks.

## pack.json reference

All text is **plain text**. Use `\n` for line breaks; the app handles all styling (for example, prompts are always shown bold).

| Field | Required | Description |
|---|---|---|
| `formatVersion` | ✅ | Pack format version. Currently `1`. |
| `id` | ✅ | Lowercase slug, e.g. `nexus-breach`. Never change it after release. |
| `version` | | Your content version, e.g. `1.0.0`. Display only — editing text doesn't reset anyone's progress. |
| `meta.title` / `meta.description` | ✅ | Shown on the case picker. |
| `meta.author`, `estimatedMinutes`, `difficulty`, `tags` | | Extra details for the case picker. |
| `database` | ✅ | `{ "file": "database.sql" }` in a folder, or `{ "sql": "…" }` in a single-file bundle. |
| `ui.teaser` | ✅ | One or two sentences on the case picker card. |
| `ui.header.eyebrow` | ✅ | Small heading on the HQ screen, e.g. `NEXUS FINANCIAL // IR PORTAL`. |
| `ui.status.active` / `resolved` | ✅ | Status light text before and after the case is solved, e.g. `BREACH ACTIVE` / `CASE RESOLVED`. |
| `ui.stats[]` | | Boxes in the HQ incident strip: `{ label, value, resolvedValue?, tone? }`. `resolvedValue` replaces `value` once the case is solved; `tone` is `"danger"` (red) or `"warning"` (amber). Use as many as you like, or none. |
| `ui.briefing` | ✅ | `{ title, resolvedTitle, body }` — the HQ briefing panel. |
| `tracks[]` | ✅ | One or more tracks (see below). |
| `finale` | ✅ | The final question (see [The finale](#the-finale)). |

### Tracks

Tracks can be played in any order. Tasks inside a track unlock one after another. The app numbers tracks ("TRACK 01") and picks their colours from their position.

| Field | Required | Description |
|---|---|---|
| `id` | ✅ | Slug, e.g. `basic`. |
| `title` | ✅ | e.g. `Field Analyst`. |
| `level` | ✅ | Badge text, e.g. `Basic`. |
| `description` | ✅ | The track's "Mission briefing". |
| `skills` | | SQL skills practised, shown as chips. |
| `completion` | ✅ | `{ title, body }` shown when the track is finished. |
| `tasks` | ✅ | One or more tasks. |

## Writing tasks

```json
{
  "id": "shell-accounts",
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

| Field | Required | Description |
|---|---|---|
| `id` | ✅ | Slug, unique across the whole pack. Keep it stable — progress is saved against it. |
| `story` | ✅ | Narrative shown above the editor. |
| `prompt` | ✅ | The question the learner must answer. |
| `clue.word` | ✅ | Word awarded when the task is solved. |
| `clue.evidence` | ✅ | One-line fact added to the **evidence board**, which learners can see throughout the game and use in the finale. Can reference other clues — see [Linking evidence](#linking-evidence-with-clue-references). |
| `hints` | ✅ | 1–3 hints, from a gentle nudge to near-solution. Hints that look like SQL get an "Insert into editor" button automatically. |
| `solution` | ✅ | A reference query. Shown on request (the task is then marked *assisted*) and run by the automated tests. |
| `check` | ✅ | How the answer is checked — see below. |
| `answerPlaceholder` | | Grey text in the empty answer box, e.g. `user_id:count`. **Must not contain the answer.** |
| `feedback` | | Shown on a wrong answer. Defaults to a generic message. |
| `successMessage` | | Shown on a correct answer. Defaults to a generic message. |

**Good hints** move from *what to think about* → *which SQL feature to use* → *nearly the whole query*.

## Linking evidence with [CLUE] references

Make learners connect the evidence instead of reading it off one card. Write another clue's word in square brackets and it becomes a reference:

```json
{ "word": "ORIGIN",   "evidence": "First hostile contact: port 443 at 02:09:00. Nothing external happened before then." },
{ "word": "EXPUNGED", "evidence": "The erasures only reach back to the first contact in [ORIGIN]. Anything logged before that survived." }
```

- A few **anchor** clues state concrete facts (a time, an IP range, a table). **Lead** clues point back at them, so the learner has to cross-reference the board to build the final query.
- On the evidence board a reference appears as a chip; clicking it highlights the clue it points to. If that clue hasn't been found yet, the chip shows as locked.
- References work in `story`, `prompt`, `hints` and `clue.evidence`. Use the exact clue word in capitals; a reference to a clue that doesn't exist is a validation error.
- **Reference clues, don't repeat answers.** Write "the account in [CROWN]" rather than "user 11", and "the internal range from [TERMINUS]" rather than `10.%`. Learners then use the evidence board instead of reading the previous answer off the screen. Clicking a chip in a story, prompt or hint shows that clue's evidence note, so make sure each referenced note states the fact the next step needs.
- A task may reference clues from earlier tasks in its own track, or from any other track. Referencing a clue found later in the same track is an error, because the learner can't have it yet. Clues from another track show as locked (with where to find them) until that track is played.
- Not every clue has to feed the finale — a mix of leads and plain story facts works well.

## How answers are checked

```json
"check": { "answer": 210, "accept": [], "caseSensitive": false, "tolerance": 0 }
```

| Learner types | `answer` | Passes? | Rule |
|---|---|---|---|
| ` 8 ` | `8` | ✅ | Surrounding spaces are ignored |
| `8.0` | `8` | ✅ | Numbers compare by value |
| `436,200` | `436200` | ✅ | Thousands separators are ignored |
| `data_exfil` | `"DATA_EXFIL"` | ✅ | Case-insensitive unless `"caseSensitive": true` |
| `4 : 3` | `"4:3"` | ✅ | Spaces around `:` `,` `/` `-` are ignored |
| `12.35` | `12.3456` with `"tolerance": 0.01` | ✅ | `tolerance` allows a small numeric difference |
| `210000` | `210` (the prompt asks for MB) | ❌ | No unit conversion — ask for the unit you want |

- `answer` may be a number (`3`) or text (`"4:3"`).
- `accept` lists genuine alternatives (e.g. two valid spellings).
- `tolerance` only applies to numeric answers.

## The finale

Every pack ends with a finale that unlocks once **all** tracks are complete. It's a real SQL task: the answer must be found by querying, never simply read off an earlier screen. Use the evidence board to give learners the facts they'll need to combine.

The finale has the same fields as a task, except `clue`, plus:

| Field | Required | Description |
|---|---|---|
| `requires` | ✅ | Currently always `"all"`. |
| `victory` | ✅ | `{ eyebrow, title, message }` for the victory screen, e.g. `CASE CLOSED // NX-2024-0603`, `INSIDER IDENTIFIED`. |

## database.sql

Packs run on **SQLite** (in the browser) behind a MySQL compatibility layer, so learners write MySQL. When writing `database.sql`:

- Use SQLite-compatible types: `INTEGER`, `REAL`, `TEXT`. MySQL types like `VARCHAR(100)` also work.
- Text columns automatically compare case-insensitively, like MySQL.
- Store decimal data as `REAL`. Integer division follows SQLite (`5/2 = 2`).
- Dates are text in `YYYY-MM-DD HH:MM:SS` format; MySQL date functions (`YEAR()`, `DATE_FORMAT()`, `DATEDIFF()` …) understand it.
- The database is read-only for learners, so tasks can only ask for `SELECT`-style queries.
- Comments (`--`, `#`, `/* */`) are fine.

See the main README's *Supported MySQL features* section for the full list.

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

Bundles are limited to 5 MB. The app will also accept `pack.json` + `database.sql` dropped together, and offer a "Download as single file" button, so you rarely need to build a bundle by hand.

## Validation errors

Invalid packs are rejected with every problem listed at once, pointing at the exact place:

```text
tracks[0] (basic) › tasks[2] (shell-accounts): missing required field "solution"
tracks[0] (basic) › tasks[2] (shell-accounts): unknown field "hint" — did you mean "hints"?
tracks[0] (basic) › tasks[2] (shell-accounts) › hints: must have 1–3 items (has 4)
finale › answerPlaceholder: must not reveal the answer ("ann")
tracks[1] (advanced) › tasks[6] (erased-logs) › clue › evidence: references unknown clue [ORIGN]
database: use exactly one of "file" or "sql"
```

Unknown fields are always errors, so typos never fail silently.
