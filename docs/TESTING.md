# Testing

The pages in this repo have no dependencies and no build step. The tests do: they need Node 22 or newer and Playwright, both declared in `package.json` at the repo root. Nothing from `package.json` is used by the pages.

State as of commit `f59bdc5`: 34 tests, 32 passing, 2 marked `todo`. The first CI run passed in 1 min 22 s.

## Running

```sh
npm ci
npx playwright install chromium   # once; add --with-deps on a bare Linux machine
npm test                          # everything
npm run test:logic                # Node only, no browser, about 35 s
npm run test:browser              # Chromium, about 11 s
```

To use an installed Chrome instead of the downloaded Chromium:

```sh
PW_EXECUTABLE=/usr/bin/google-chrome npm run test:browser
```

A single file: `node --test tests/opus.logic.test.mjs`.

## What is tested

| File | Applies to | Runs in | Tests | Covers |
|---|---|---|---|---|
| `tests/brief.static.test.mjs` | every `<model>/` | Node | 1 + 3 per model | Folder holds only `index.html` (plus optional `README.md`); no external URLs in `script`/`link`/`img`/media tags, no `@import`, `fetch`, dynamic `import()`; a link with `href="../"` |
| `tests/brief.browser.test.mjs` | every `<model>/` | Chromium | 6 per model | On desktop (1440×900) and phone (360×800, touch, DPR 2): loads with no page or console errors and no network requests; the `../` link is visible and in a corner; the page does not scroll |
| `tests/opus.logic.test.mjs` | `opus/` | Node | 16 | Game rules, listed below |
| `tests/opus.browser.test.mjs` | `opus/` | Chromium | 6 | Start screen, play, game over with final length, restart; leaderboard, length readout and minimap are drawn; mouse steering, mouse-button and Space boost; touch steering and the BOOST button |
| `tests/opus.known-issues.test.mjs` | `opus/` | Node | 2 `todo` | Problems 1 and 2 from the review |

A new implementation folder is picked up by the two `brief.*` files automatically. The `opus.*` files use Opus's own internal names (`snakes`, `player`, `step`, ...) and do not apply to other implementations.

### `opus.logic.test.mjs`

| Test | Brief requirement |
|---|---|
| New game: player at the centre, 14 bots, 1100 food, no bot within 500 of the spawn | Food scattered across the world; bots |
| World is bigger than the screen | Circular world bigger than the screen |
| A heavier snake is longer and thicker | Eating makes the snake longer and thicker |
| Eating adds the pellet's value and removes it | Food |
| Food near the head is pulled towards it | (extra) |
| Boost: 340 vs 165 px/s, burns 7 mass/s, drops a trail behind | Boost is faster, burns length, drops food |
| Boost does nothing at mass 14 | (implementation rule) |
| Player turns to the input angle and boosts on input | Steering |
| World edge kills, body becomes food, game ends | Touching the edge kills |
| Head into a body: the one who hits dies, the other survives | Head touching a body dies and turns into food |
| A bot that hits the player dies and is replaced | Same, for bots |
| Head-on: the lighter snake dies | (extra) |
| No self-collision | (implementation rule) |
| Game over shows `Length N`, best is stored, restart gives a fresh game | Game-over screen with final length, restart |
| Camera follows the head and zooms out with growth | Camera follows and zooms out |
| Bots only, 3 simulated minutes: count stays 14, no NaN, food within bounds, total mass more than doubles, at most 2 wall deaths | Bots look for food and try not to crash |

### Known issues as `todo` tests

`node:test` runs a `todo` test and reports it, but a failure does not fail the suite. Both currently fail, as expected:

| Test | Current result |
|---|---|
| Fewer than 5% of bots die within a second of spawning, 10 simulated minutes | 28 of 141 deaths (20%) |
| A snake keeps getting longer above mass 765 | 700 segments at mass 765 and at mass 3000 |

When an implementation fixes one of these, remove `todo` from that test so it starts guarding the fix.

## How the logic tests work

`tests/helpers/harness.mjs` reads `<model>/index.html`, takes its single inline `<script>` and runs it unmodified in a Node `vm` context with:

- a stubbed `document`, `window`, canvas context, `localStorage` and `matchMedia`;
- `Math.random` replaced by a seeded generator, so every run is identical;
- `setTimeout` callbacks queued until the test calls `flushTimers()`.

Tests then evaluate expressions in the game's own scope, for example `g.run('player.mass')`, and advance time with `g.advance(seconds)`, which calls the game's `step(1/60)`.

To count causes of death, the bot tests wrap the game's global `kill` and `spawnBot` functions at run time. The game file is not edited.

## How we know the tests detect breakage

Before committing, `opus/index.html` was deliberately broken in 12 ways, one at a time, and the full suite was run against each. Every mutation failed at least one test, except one that turned out not to change behaviour:

| Mutation | Failing tests |
|---|---|
| Wall no longer kills | 4 |
| Boost costs nothing | 1 |
| Back link points elsewhere | 3 |
| External script added | 5 |
| Body collision removed | 2 |
| Leaderboard not drawn | 2 |
| Minimap not drawn | 2 |
| Snake radius fixed | 2 |
| Camera zoom fixed | 1 |
| Game over without the length | 3 |
| Space no longer boosts | 1 |
| Bots' "near the wall" rule removed | 0: the danger probe alone still keeps bots off the wall |
| Both wall-avoidance mechanisms removed | 1 (23 of 51 deaths at the wall) |

## Not covered

- Real frame rate. The brief asks for 60 fps; no test measures it.
- A real phone. The phone tests are Chromium with a 360×800 touch viewport. They do not reproduce the mobile address bar, so problem 3 from the review (`100vh`) is not tested.
- Simultaneous two-finger input (steering while holding BOOST). The tests check each input separately.
- Whether the game is fun, fair, or good-looking.
- Line or branch coverage is not measured.

## CI

`.github/workflows/tests.yml` runs on every push to `main`, on pull requests, and on manual dispatch. Steps: checkout, Node 22, `npm ci`, `npx playwright install --with-deps chromium`, logic tests, browser tests.

The Pages deploy is a separate workflow and does not wait for the tests. A push with failing tests is still published. See [PAGES.md](PAGES.md).

Check a run:

```sh
gh run list --repo cichockimc/model-fool-around --workflow tests.yml --limit 3
```
