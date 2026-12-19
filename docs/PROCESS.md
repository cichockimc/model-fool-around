# Process: how a round runs

A round is one brief, one or more implementations of it, and reviews of those implementations. Round 1 (slither-lite) set the pattern described here.

## Roles

| Role | Does | Output |
|---|---|---|
| Owner | Writes the brief, picks the models, plays the result | `BRIEF.md` |
| Implementer | Builds the brief | `<model>/index.html` |
| Reviewer | Criticises one implementation against the brief | `reviews/<reviewer>-on-<model>.md` |

In round 1 the implementer was Claude Opus 5.5 and the reviewer was Claude Fable 5.2.

## Naming

- `<model>` and `<reviewer>` are short lowercase names: `opus`, `fable`, `sonnet`, `codex`.
- A folder name must not start with `_` or `.` (see [PAGES.md](PAGES.md)).
- Record the full model name and version in `index.html` and in the README status table, for example "Claude Opus 5.5". The short name alone does not say which version produced the result.

## Adding an implementation

1. Start a fresh session with the model. Give it the text of `BRIEF.md` below the `---` line, word for word, with `<model>` replaced by the folder name. Add nothing else about the task.
2. The model writes `<model>/index.html`: one file, no build step, no external dependencies, with a link back to `../`.
3. Add a row to the round's list in the root `index.html`, following the existing row:

   ```html
   <li><a class="v" href="<model>/"><span>slither-lite</span><span class="m">Full Model Name</span></a></li>
   ```

4. Add the implementation to the status table in `README.md`.
5. Optionally add `<model>/README.md` with technical notes. `opus/README.md` is the reference for what it covers.
6. Run `npm test`. The `brief.*` tests pick up the new folder automatically and check the parts of the brief that do not depend on the implementation's internals. See [TESTING.md](TESTING.md).
7. Commit, push to `main`, confirm the deploy as described in [PAGES.md](PAGES.md), and check that the `tests` workflow is green.

Record what the implementer did and did not test. For `opus/`, the implementer stated that it had not tried the game on a real phone.

## Commissioning a review

1. Start a fresh session with the reviewing model and give it the repository.
2. Ask for a critique of `<model>/` against `BRIEF.md`, written to `reviews/<reviewer>-on-<model>.md`. A prompt that works:

   > Review `<model>/` against `BRIEF.md` as a senior engineer. Run it, do not only read it. Write the result to `reviews/<reviewer>-on-<model>.md`.

3. Link the review from the root `index.html` and from the README status table. The round 1 row links to the file on github.com:

   ```html
   <li><a class="v" href="https://github.com/cichockimc/model-fool-around/blob/main/reviews/<reviewer>-on-<model>.md"><span>review of <model>/</span><span class="m">Full Reviewer Name</span></a></li>
   ```

A model does not review its own implementation.

### What a review contains

The round 1 review has these sections, and later reviews should keep them so reviews can be compared:

1. Header: reviewer, commit reviewed, date.
2. Verdict in a few sentences.
3. Method: what was read, what was run, and what was not checked.
4. Compliance table: one row per requirement of the brief.
5. Problems, ordered by severity, each with line references, evidence, and a proposed fix.
6. Performance, with the measurement conditions.
7. What is good.
8. Suggested order of fixes.

Every claim is either measured, read from the code with a line reference, or marked as unverified. A review states the commit it looked at, because the implementation may change afterwards.

## Tests for an implementation

- The `brief.*` tests apply to every implementation without changes.
- Rule-level tests (`tests/<model>.logic.test.mjs`, `tests/<model>.browser.test.mjs`) depend on the implementation's internal names and have to be written per model. `tests/opus.*` is the reference.
- A problem found in a review can be recorded as a `todo` test in `tests/<model>.known-issues.test.mjs`. It documents the problem in executable form without turning CI red.
- Tests are written by the reviewer or the owner, not by the implementer. They are not part of what is being compared.

## Comparison rules

- Same brief text for every implementer in a round. Once a round has an implementation, `BRIEF.md` is frozen. A changed brief starts a new round.
- One attempt per model is what gets compared. If an implementation is fixed after a review, keep the reviewed commit hash in the review so the original remains identifiable in git history.
- The owner does not hand-edit a model's `index.html`. Fixes come from the model, in response to a review or a bug report, and are committed separately from the original.
- A review is fixed to the commit named in its header. After fixes, add a new review file or a dated follow-up section instead of rewriting the old findings.

## Starting a new round

Round 2 (bmw-e39) put its brief and model folders under one round folder: `bmw-e39/BRIEF.md` and `bmw-e39/<model>/index.html`. The link back to the version list is `../../`. Round 1 stays in the repository root. The `brief.*` tests cover round 1 only; round 2 has no tests yet.
