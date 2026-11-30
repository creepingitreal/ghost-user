# Tips for writing a pack

Craft advice for writing a case that's fun to solve. The rules are in the [authoring guide](README.md); these tips are about making a case good.

## Stories

- **Keep each story short:** two or three short paragraphs. Learners read it between queries, so lead with the new situation and end on why this question matters now.
- **Give every task a reason.** "The logs show something odd at 02:14" makes the next query feel like detective work, not an exercise.
- **Name the tables and columns** a learner needs if they haven't met them yet. A story is also the place to introduce the schema.
- **Hold the answer back.** If a story says "user 11 keeps appearing", the question that finds user 11 is already solved.

## Prompts

- **Ask exactly one thing,** and say what form the answer takes: a number, a username, `user_id:count`. Ambiguous prompts are the main cause of "right query, wrong answer".
- **Name the unit** when there's a conversion: "in megabytes", "in whole days". The checker never converts units.
- **Say how to break ties**, or pick data where there are none: "the *earliest* login", "if two match, give the lower id".
- **Prefer questions a query can settle,** like "How many…", "Which account…", "What was the first…", over open questions like "What's suspicious?".

## Clues and evidence

- **The word is a label, the evidence note is the fact.** Pick a short, memorable word (`SIEGE`, `ORIGIN`). Put the value in the note: "Attacker IP: 185.220.101.34", not "You found the IP".
- **Write the note as a finding, not an instruction:** "Root was granted with no approval step", not "Remember to check approvals".
- **Make clues pay off.** Clues a later question uses get **★ Needed later** automatically, so a pack where several clues feed the finale feels like a real investigation.
- **One fact per note.** If a note needs two sentences to explain, it's probably two clues.

## Hints

Write up to three hints that each give away a little more:

1. **The idea:** what to look for. *"A missing value isn't an empty string — SQL has a special test for it."*
2. **The tool:** which SQL feature fits. *"You want rows where ANY field is missing: think OR, not AND."*
3. **Almost the query:** a skeleton with gaps. *"SELECT COUNT(\*) FROM users WHERE username IS NULL OR …"*

- **Don't skip straight to the solution.** The **Show Solution** button already does that, and using it marks the task *assisted*.
- **Use placeholders** like `<the account id>` in skeleton queries instead of real values or `[CLUE]` references.
- **A hint that starts with `SELECT`, `WITH`, `DESCRIBE` or `SHOW`,** or that spans several lines, gets an *Insert into editor* button. Write it as runnable SQL.

## Answers and checks

- **Prefer answers the result shows directly:** a count, a name, an id. Then the result check works with no extra setup.
- **Derived answers** (`4:3`, a unit conversion) need `resultContains`, so the app knows what the query result should show.
- **Use `accept` for real alternatives only,** e.g. two spellings. It shouldn't widen the check because a prompt was vague: fix the prompt instead.
- **Write `feedback` for the most likely mistake:** "any one field missing, not all of them" helps far more than "try again".
- **Keep `answerPlaceholder` to a format,** like `number of accounts` or `user_id:count`. Validation rejects one that reveals the answer.

## Data

- **Plant the trail on purpose.** Decide the story's facts first, then write rows that make each answer findable, and only by the query you intend.
- **Add red herrings.** A second suspect who matches most filters, like the Nexus Breach's `bob.hayes`, rewards the learner who adds the last condition.
- **Keep it small enough to read:** tens of rows per table, not thousands. Learners should be able to eyeball a `SELECT *`.
- **Use realistic values:** timestamps, internal and external IPs, plausible names. They make the case feel real and give filters something to bite on.

## Testing your pack

- **Play it yourself without the solutions,** start to finish, in a fresh browser session.
- **Have someone else try one track.** Wherever they get stuck, the prompt or a hint needs work.
- **Drop the pack on the case picker after every change.** It validates everything and runs every solution, so mistakes show up immediately.
