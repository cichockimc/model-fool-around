# opus/ · technical notes

Implementation of [BRIEF.md](../BRIEF.md) by Claude Opus 5.5. One file, [`index.html`](index.html), 480 lines, about 20 kB, Canvas 2D, no dependencies.

- Play: https://cichockimc.github.io/model-fool-around/opus/
- Review: [../reviews/fable-on-opus.md](../reviews/fable-on-opus.md)

Everything below describes `index.html` as of commit `6f76ed4`. Line numbers refer to that commit. These notes were written by the reviewer (Claude Fable 5.2) from the code, not by the implementer.

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Steer | Move the mouse. The snake turns towards the pointer. | Touch or drag on the screen. The snake turns towards the finger. |
| Boost | Hold a mouse button, or hold Space | Hold the on-screen BOOST button (bottom right) |
| Start / restart | Click "Play" / "Again" | Tap "Play" / "Again" |

Details:

- The steering angle is measured from the centre of the screen to the pointer, not from the snake's head (l. 306). The camera keeps the head near the centre.
- Until the first pointer event on the canvas the steering angle is 0, so in the first game the snake heads right. After a restart it keeps the last steering angle.
- The BOOST button is shown when the device reports a coarse pointer, or after the first touch on the canvas (l. 311, 319).
- Steering and BOOST are handled as separate pointers, so they are meant to work at the same time with two fingers. Not tested on a device.
- There is no keyboard shortcut for start or restart.

## Rules

- The world is a circle of radius 2600 centred on (0, 0). Units are world pixels.
- A snake dies when its head goes past radius `2600 − 0.5·r`, where `r` is its body radius (l. 275).
- A snake dies when its head comes within `0.7·r_head + 0.9·r_body` of a segment of another snake (l. 280). Because this is less than the sum of the two radii, the head must overlap the body visibly before it counts.
- Head-on exception: against the first two segments of the other snake, only the lighter snake dies (l. 286). Equal mass: neither dies from that contact.
- A snake cannot collide with itself.
- All deaths in a frame are decided before any snake is removed, so two snakes can kill each other in the same frame.
- A dead snake leaves about 60% of its mass as food in its own colour, one pellet on every second segment (l. 235–243).

## Numbers

Constants (l. 41–49):

| Constant | Value | Meaning |
|---|---|---|
| `WORLD_R` | 2600 | World radius |
| `FOOD_TARGET` | 1100 | Ambient food kept in the world |
| `BOT_COUNT` | 14 | Bots alive at any time |
| `START_MASS` | 20 | Player's starting mass |
| `BASE_SPEED` | 165 | Speed, px/s |
| `BOOST_SPEED` | 340 | Speed while boosting, px/s |
| `BOOST_COST` | 7 | Mass burned per second of boost |
| `MIN_BOOST_MASS` | 14 | Boost only works above this mass |
| `MAX_SEGS` | 700 | Segment cap per snake |

Derived quantities, with `m` = mass:

| Quantity | Formula | Line |
|---|---|---|
| Body radius `r` | `7 + 0.75·√m` | 101 |
| Segment spacing | `0.55·r` | 102 |
| Segment count | `min(700, floor(12 + 0.9·m))` | 103 |
| Turn rate, rad/s | `5.2 / (1 + r/40)` | 110 |
| Food pellet radius | `3 + 2.2·√value` | 83 |

Worked values:

| Mass | Radius | Segments | Notes |
|---|---|---|---|
| 20 | 10.4 | 30 | Start. Body about 165 px long. |
| 100 | 14.5 | 102 | |
| 765 | 27.7 | 700 | Segment cap reached. Above this the snake only gets thicker. |
| 3457 | 51.1 | 700 | Camera stops zooming out. |

"Length" in the HUD, on the leaderboard, and on the game-over screen is `floor(mass)`, not the segment count.

## Food

- Ambient food: value uniform in 0.6–1.6, random colour, placed uniformly inside radius 2580 (l. 85–87).
- Refill: when the world holds fewer than 1100 pellets, up to 20 are added per frame (l. 299).
- Cap: above 2750 pellets, the oldest are removed (l. 300).
- Eating: a pellet is eaten when it is within `r + 4 + 0.5·pellet radius` of a head. Its value is added to mass (l. 265).
- Magnet: a pellet within `r + 26` of a head moves towards it at 220 px/s (l. 266).
- Boost trail: every 0.12 s of boosting drops one pellet of value 0.672 at the tail, in the snake's colour (l. 129–133). That returns 80% of the burned mass to the world.

## Bots

Spawning (l. 212–218):

- 14 bots. A dead bot is replaced in the same frame.
- Position: uniform inside radius 2200. Mass: uniform in 15–120. Colour: one of 10. Name: one of 17. Colours and names are drawn with repetition, so duplicates occur.
- At the start of a game, no bot head is within 500 of the player's spawn at (0, 0) (l. 228–230). Later respawns have no such check, neither against the player's position nor against other snakes' bodies.

Decision loop, run every 0.08–0.14 s per bot (l. 148–188), first match wins:

1. Danger ahead. Four probe points are placed along the current heading, out to `90 + 3·r`. A probe past radius `2600 − 2·r` adds 2. A probe within `r_other + r + 10` of another snake's body adds `5 − k` for probe `k` (1 nearest, 4 farthest), using every second segment. If the total is above 0, the bot picks the heading offset among 0, ±0.5, ±1.0, ±1.6, ±2.4 rad with the best score `−10·danger − |offset|`.
2. Near the wall. Farther than 2340 from the centre: steer to the centre with ±0.4 rad of noise.
3. Food. Among pellets within a ±420 box, pick the best `value / distance · (1.4 + cos(angle to pellet))` and steer to it. If its value is above 3 and the bot's mass is above 40, there is a 25% chance of a 0.6 s boost.
4. Otherwise wander: add ±0.6 rad to the target heading.

Bots do not hunt other snakes, do not encircle, and only look along their own heading.

## Camera and HUD

- The camera moves 20% of the way to the player's head each frame (l. 344).
- Target zoom is `base · max(0.42, 1.15 − r/70)`, approached by 5% per frame (l. 345–347). `base` is `shorter side / 620` when the shorter side of the viewport is under 600 px, otherwise `shorter side / 900`.
- Both smoothings are per frame, not per second, so they behave differently at 120 Hz than at 60 Hz. The simulation itself uses elapsed time.
- "Length N" is drawn bottom left.
- Leaderboard, top right: top 8 by mass, or top 5 when the viewport is narrower than 600 px. The player's row is green. A player outside the top rows is not listed.
- Minimap, bottom right: radius `min(56, 9% of the shorter side)`. Other snakes' heads are grey 2 px squares, the player is a green dot. On touch devices it is drawn above the BOOST button.
- "← all versions" in the top-left corner links to `../`.

## Screens and state

| State | What runs |
|---|---|
| `menu` | Start panel over a background of 14 bots. Bots think and move on a 60 Hz timer but do not eat or collide (l. 464–476). |
| `play` | Full simulation. |
| `dead` | The world keeps simulating behind the game-over panel, which appears 700 ms after death. |

The game-over panel shows the final length, the player's rank at the moment of death, and the best length. The best length is stored in `localStorage` under `slither-lite-best`.

## Code map

| Lines | Section |
|---|---|
| 7–22 | CSS |
| 25–36 | Markup: canvas, back link, BOOST button, overlay panel |
| 40–52 | Constants, palette, bot names |
| 54–64 | Canvas sizing. Device pixel ratio is capped at 2. |
| 66–78 | Helpers |
| 80–87 | Food |
| 89–206 | `Snake` class: movement (`update`), bot AI (`think`, `danger`) |
| 208–245 | Game state, `spawnBot`, `newGame`, `kill` |
| 247–301 | `step(dt)`: input, AI, movement, eating, collisions, refill |
| 303–319 | Input handlers |
| 321–335 | Overlay and game over |
| 337–453 | Rendering: world, food, snakes, leaderboard, minimap |
| 455–477 | Main loop and menu background |

Frame loop: `requestAnimationFrame`, with the time step clamped to 0.05 s (l. 458). Below 20 fps the game runs in slow motion instead of taking larger steps.

Performance techniques used: per-snake bounding boxes for collision, AI and drawing; off-screen food and segments are skipped when drawing.

## Known issues

Full evidence and line references are in the [review](../reviews/fable-on-opus.md). Summary:

1. Bot mass grows without limit and bots respawn without checking for free space. In a 20-minute simulation about 25% of new bots died within a second of spawning, and the largest bot reached mass 3407 after 15 minutes.
2. Segment count stops at 700 (mass 765) while "Length" keeps counting mass.
3. The canvas is sized with `100vh` in CSS but with `window.innerHeight` in script (l. 10, 60). On Android Chrome with the address bar visible this may stretch the picture and cut off the "Length" label. Not confirmed on a device.
4. Smaller items: duplicate bot names, no rank for a player outside the top rows, minimap without bodies, bot name labels unreadable when zoomed out.

## Automated tests

`tests/opus.logic.test.mjs`, `tests/opus.browser.test.mjs` and `tests/opus.known-issues.test.mjs`, plus the generic `tests/brief.*` files. They run in CI on every push. What they cover and what they do not is in [../docs/TESTING.md](../docs/TESTING.md). The two known-issue tests currently fail by design and are marked `todo`.

## What has been tested by hand

The checks below were done once during the review, before the automated tests existed.


| Check | Result |
|---|---|
| Headless Chrome, 1440×900, mouse | Loads, starts, no console errors |
| Headless Chrome, emulated phone 360×800, touch, DPR 2 | Loads, starts, layout fits portrait, no console errors |
| `step()` in Node, bots only, 2 × 20 simulated minutes | Average 0.35–0.75 ms per step, worst 13 ms |
| Draw-call cost of `render()` late in a game, headless Chrome | 4.6–5.9 ms per frame, rasterisation not included |
| Real phone | Not tested, by the implementer or the reviewer |
| Real frame rate on any device | Not measured |
| A long game with a human player | Not tested |
