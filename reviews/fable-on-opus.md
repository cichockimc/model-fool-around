# Review: `opus/` against `BRIEF.md`

Reviewer: Claude Fable 5.2. Commit reviewed: `6f76ed4`. Date: 2026-12-19.

Originally written in Polish (commit `8e0890e`). This is a translation with the findings unchanged.

## Verdict

The brief is met in full and the first minutes of play are good. The game degrades after about 5–10 minutes: nothing limits bot growth, the world fills up with a few giants, and new bots die the moment they appear. That is the main thing to fix. The rest is small, plus one item that needs checking on a real phone.

## Method

- Read all of `opus/index.html` (480 lines).
- Ran the game logic (`step`) in Node with a stubbed DOM, a world with bots only, 2 runs of 20 simulated minutes at 60 Hz. The only change to the code was counters for causes of death.
- Opened the page in headless Chrome at 1440×900 and in phone emulation at 360×800 (touch, DPR 2). No console errors, start and play work.
- Not checked: a real phone, real fps (headless has no GPU), a game with a human player longer than a few seconds.

## Compliance with the brief

| Requirement | Status |
|---|---|
| Circular world, camera follows the player, zooms out with growth | present (l. 343–347) |
| Steering by mouse / finger | present |
| Boost: mouse, Space, button; burns length, drops food | present (l. 126–134) |
| Food; snake gets longer and thicker | present, but length stops at mass ~765 (see 2) |
| Bots look for food and avoid crashing | present, with the caveat in 1 |
| Head into another body = death and food; world edge kills | present (l. 270–294) |
| Start screen, game over with final length, restart | present |
| Leaderboard and minimap | present |
| Phone (touch, portrait) and desktop at 60 fps | portrait layout correct; fps not measured |
| Link to `../` | present |

Extras beyond the brief: in a head-on collision the bigger snake wins, best score in `localStorage`, a background of bots on the start screen.

## Problems

### 1. The world clogs up and bots die on spawn (serious)

Measured in simulation:

| Minute | Largest snake (mass) | Average mass |
|---|---|---|
| 0 | 109 | 63 |
| 5 | 1136 | 393 |
| 10 | 2341 | 474 |
| 15 | 3407 | 637 |

- In the first 3 minutes 12 bots died, 1 of them within a second of appearing.
- Over 20 minutes 353 and 399 bots died (two runs), 86 and 103 of them within a second of appearing, about 25%.
- Median bot lifetime in a 20-minute run: 14–15 s.

Causes in the code:

- `spawnBot` (l. 212–218) picks a random point without checking that it is free or that it is outside the player's view. The exclusion around the start point exists only in `newGame` (l. 228–230).
- Nothing slows growth: 1100 pellets are replenished constantly (l. 299), a dead snake returns 60% of its mass, and the largest bots almost never die.

Effect on the player: after a few minutes the leaderboard is a handful of snakes at 1000–3000, most bots are fresh meat living for a dozen seconds or so, and bots can pop into view out of nowhere. In the simulation a snake was killed 5 times in 20 minutes by a bot that had appeared less than a second earlier. The same can happen to the player, with no defence.

Proposed fix: on spawn, reject points closer than ~300 px to any segment and points inside the player's view; add a brake on growth (for example slow mass decay above a threshold, or less food in the world as total mass rises).

### 2. Length stops growing at mass ~765 (medium)

`MAX_SEGS = 700` (l. 49, 103). Above that mass the snake only gets thicker, while the "Length" counter keeps rising because it shows mass. The brief says "longer and thicker". Worth considering: sparser segments for large snakes instead of a hard cap.

### 3. Canvas `100vh` on a phone (to confirm on a device)

CSS stretches the canvas to `100vh` (l. 10), while the resolution and the aiming centre are computed from `window.innerHeight` (l. 60, 306). In Chrome on Android with the address bar visible, `100vh` is larger than `innerHeight`. If that applies, the picture will be slightly stretched vertically and the "Length" label in the bottom-left corner cut off. Emulation does not reproduce this, so it is a conclusion from the code, not a measurement. Test: during play, is "Length N" visible at the bottom left. Fix: `height: 100dvh`.

### 4. Minor

- Bot names are drawn with repetition (l. 214): in the emulation screenshot the leaderboard had "Kabanos" in 1st and 2nd place.
- A player outside the top 5 / top 8 is not on the leaderboard, so they do not know their rank until they die (l. 427).
- The minimap shows heads only (l. 445–449). Late in a game it does not show where the giants' bodies lie, and those are what kill.
- Bot labels scale with zoom (l. 420) and are unreadable when the camera is zoomed out.
- Camera smoothing is per frame, not per unit of time (l. 344, 347), so on a 120 Hz screen the camera behaves differently than at 60 Hz. The simulation itself uses `dt` correctly.
- Restart is by click only. A player boosting with Space has to reach for the mouse after dying.
- On the start screen bots neither eat nor collide, because `step` does not run then (l. 459, 468–475). Cosmetic.
- `best` is both a global (l. 209) and a local in `think` (l. 158). It works, but invites a mistake.

## Performance

`step` alone late in a game: 0.35–0.75 ms on average, 13 ms worst case. Issuing the draw calls in `render` with ~3500–3900 segments in the world and the camera on the largest snake: 4.6–5.9 ms per frame in headless Chrome on the test machine. That excludes rasterisation and says nothing certain about a phone. On desktop the headroom to 16.7 ms looks sufficient; a phone has to be measured live, ideally after 10 minutes of play.

## What is good

- Collisions are forgiving to the player (l. 280): the head has to really drive into a body, a graze does not kill.
- Bounding-box rejection in collisions, AI and drawing.
- Touch: a separate BOOST button works alongside steering with a second finger, and the minimap moves above the button.
- Wall avoidance works: 0 and 2 deaths at the edge in 20 minutes.
- One file, no dependencies, 20 kB.

## Order of fixes

1. Safe bot spawn (out of view, away from bodies).
2. A brake on mass growth in the world.
3. `100dvh`, once confirmed on a phone.
4. Unique names, player's rank on the leaderboard.
