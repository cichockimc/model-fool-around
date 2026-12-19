# model-fool-around

One brief, several AI models, results side by side on GitHub Pages. One model implements the brief, another reviews the implementation as a senior engineer would.

[![tests](https://github.com/cichockimc/model-fool-around/actions/workflows/tests.yml/badge.svg)](https://github.com/cichockimc/model-fool-around/actions/workflows/tests.yml)

- Live site: https://cichockimc.github.io/model-fool-around/
- Source: https://github.com/cichockimc/model-fool-around

## Status

| Round | Brief | Implementation | Review |
|---|---|---|---|
| 1 · slither-lite | [BRIEF.md](BRIEF.md) | [opus/](opus/) by Claude Opus 5.5 ([play](https://cichockimc.github.io/model-fool-around/opus/), [technical notes](opus/README.md)) | [reviews/fable-on-opus.md](reviews/fable-on-opus.md) by Claude Fable 5.2 |
| 2 · bmw-e39 | [bmw-e39/BRIEF.md](bmw-e39/BRIEF.md) | [bmw-e39/fable/](bmw-e39/fable/) by Claude Fable 5.2 ([view](https://cichockimc.github.io/model-fool-around/bmw-e39/fable/), [technical notes](bmw-e39/fable/README.md)) | none yet |

Planned for comparison, not started: Sonnet, Codex.

## Repository layout

| Path | What it is |
|---|---|
| `index.html` | The list of versions served at the site root. Hand-written static HTML, one row per implementation or review. |
| `BRIEF.md` | The prompt every implementing model gets, word for word. |
| `<model>/index.html` | One self-contained implementation: a single file, no build step, no external dependencies. Currently only `opus/`. |
| `<model>/README.md` | Technical notes for that implementation. Currently only `opus/README.md`. |
| `bmw-e39/` | Round 2. Its own `BRIEF.md` and one folder per model (`bmw-e39/fable/`). Nested one level down, so the round 1 `brief.*` tests do not pick it up. three.js is pasted into the page; it still makes no network requests. |
| `reviews/<reviewer>-on-<model>.md` | A review of `<model>/` against `BRIEF.md`, written by `<reviewer>`. |
| `docs/PROCESS.md` | How a round runs: adding an implementation, commissioning a review, comparison rules. |
| `docs/PAGES.md` | How the site is published and how to check a deploy. |
| `docs/TESTING.md` | What the tests cover, how to run them, what they do not cover. |
| `tests/` | Tests. `brief.*` files run against every implementation, `opus.*` files against `opus/` only. |
| `package.json`, `package-lock.json` | Test tooling only (Playwright). The pages do not use them. |
| `.github/workflows/tests.yml` | Runs the tests on every push to `main` and on pull requests. |

## Running locally

There is nothing to install or build. Open `index.html` or `opus/index.html` directly in a browser. `opus/index.html` was checked this way (loaded from a `file://` URL in Chrome) and runs without console errors.

## Tests

```sh
npm ci
npx playwright install chromium
npm test
```

34 tests: 32 pass, 2 are `todo` tests that record open problems from the review. Details in [docs/TESTING.md](docs/TESTING.md).

## Changing things

- New implementation or review: follow [docs/PROCESS.md](docs/PROCESS.md).
- Publishing: every push to `main` redeploys the site, whether or not the tests pass. Details in [docs/PAGES.md](docs/PAGES.md).
- `BRIEF.md` must not change once a round has an implementation. A changed brief is a new round.

## History

| Date (UTC) | Commit | Change |
|---|---|---|
| 2026-12-19 | `636f846` | Initial commit |
| 2026-12-19 | `6f76ed4` | Round 1: brief, version index, `opus/` implementation |
| 2026-12-19 | `8e0890e` | Round 1: Fable review of `opus/` |
| 2026-12-19 | `c06051a` | Review linked from `index.html` and this README |
| 2026-12-19 | `91ecbc0` | Documentation: this README, `docs/`, `opus/README.md` |
| 2026-12-19 | `0762ce6` | Review translated from Polish to English; Polish original stays in history at `8e0890e` |
| 2026-12-19 | `f59bdc5` | Tests and GitHub Actions workflow |
