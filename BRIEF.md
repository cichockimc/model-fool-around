# Brief: slither-lite

The prompt every implementing model gets, word for word.

---

Build a simplified slither.io as a single static page: `<model>/index.html`, no build step, no external dependencies, runs on GitHub Pages.

Must have:

- A circular world bigger than the screen; the camera follows the player's snake and zooms out as it grows.
- Steering towards the mouse pointer or the finger. Boost (mouse button / Space / on-screen button on touch) makes the snake faster and burns length, dropping food behind it.
- Food scattered across the world; eating it makes the snake longer and thicker.
- Computer-controlled snakes that look for food and try not to crash.
- A snake whose head touches another snake's body dies and turns into food. Touching the world edge kills too.
- Start screen, game-over screen with final length, restart.
- Leaderboard and minimap.
- Playable on a phone (touch, portrait) and on desktop at 60 fps.

Not needed: multiplayer, accounts, sound, skins.

A link back to `../` (the list of versions) in a corner.
