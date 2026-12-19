// Game rules of opus/index.html, run in Node through the harness (no browser).
// These tests reach into the implementation's own names (snakes, player, step, ...),
// so they apply to opus/ only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelFile } from './helpers/models.mjs';
import { loadGame } from './helpers/harness.mjs';

const FILE = modelFile('opus');
const PLAYER_COLOR = '#5ad17a'; // not in the ambient palette, so player-coloured food is always dropped by the player

/** Starts a game the way the Play button does. */
function start(seed = 1) {
  const g = loadGame(FILE, { seed });
  g.run(`document.getElementById('play').onclick()`);
  // helper: lay a snake out in a straight line with its head at (x, y), heading `angle`
  g.run(`function __place(s, x, y, angle) {
    s.angle = s.target = angle; const sp = s.spacing();
    for (let i = 0; i < s.segs.length; i++) { s.segs[i].x = x - Math.cos(angle) * i * sp; s.segs[i].y = y - Math.sin(angle) * i * sp; }
  }`);
  return g;
}
const playerFood = g => g.run(`foods.filter(f => f.color === '${PLAYER_COLOR}').length`);

test('new game: player at the centre, 14 bots, 1100 food, nobody on top of the player', () => {
  const g = start();
  assert.equal(g.run('state'), 'play');
  assert.equal(g.run('snakes.filter(s => !s.isBot).length'), 1);
  assert.equal(g.run('snakes.filter(s => s.isBot).length'), 14);
  assert.equal(g.run('foods.length'), 1100);
  assert.deepEqual([...g.run('[player.head.x, player.head.y, player.mass, player.alive]')], [0, 0, 20, true]);
  assert.ok(g.run('snakes.every(s => !s.isBot || Math.hypot(s.head.x, s.head.y) >= 500)'), 'no bot head within 500 of the spawn');
  assert.ok(g.run('foods.every(f => Math.hypot(f.x, f.y) <= WORLD_R)'), 'all food inside the world');
  assert.ok(g.element('overlay').classList.contains('hidden'), 'start panel is hidden');
});

test('world is bigger than the screen', () => {
  const g = start();
  assert.ok(g.run('WORLD_R * 2 > Math.max(vw, vh) / cam.zoom'), 'world diameter exceeds the visible area');
});

test('a heavier snake is longer and thicker', () => {
  const g = start();
  const small = g.run(`(() => { const s = new Snake(0, 0, '#fff', 't', true); s.update(0); return { r: s.r, n: s.segs.length, len: s.segs.length * s.spacing() }; })()`);
  const big = g.run(`(() => { const s = new Snake(0, 0, '#fff', 't', true); s.mass = 300; s.update(0); return { r: s.r, n: s.segs.length, len: s.segs.length * s.spacing() }; })()`);
  assert.ok(big.r > small.r, 'thicker');
  assert.ok(big.n > small.n && big.len > small.len, 'longer');
});

test('eating food adds its value to the mass and removes the pellet', () => {
  const g = start();
  g.run(`__place(player, 0, 0, 0); addFood(player.head.x + 3, player.head.y, 5); globalThis.__pellet = foods[foods.length - 1];`);
  const before = g.run('player.mass');
  g.advance(1 / 60);
  assert.ok(g.run('player.mass') >= before + 5);
  assert.equal(g.run('foods.includes(__pellet)'), false);
});

test('food near the head is pulled towards it', () => {
  const g = start();
  g.run(`__place(player, 0, 0, 0); addFood(player.head.x + player.r + 20, player.head.y + 6, 1); globalThis.__pellet = foods[foods.length - 1];`);
  const d0 = g.run('Math.hypot(__pellet.x - player.head.x, __pellet.y - player.head.y)');
  g.run('const __x = __pellet.x'); g.advance(1 / 60);
  assert.ok(g.run('__pellet.x') < g.run('__x'), 'pellet moved towards the head');
  assert.ok(d0 > 0);
});

test('boost: faster, burns mass, drops food behind the snake', () => {
  const g = start();
  // drive the snake directly so that eating does not disturb the mass
  const dist = boost => {
    g.run(`player.mass = 100; player.update(0); __place(player, 0, 0, 0); player.boosting = ${boost};`);
    g.run('for (let i = 0; i < 60; i++) player.update(1 / 60);');
    return g.run('player.head.x');
  };
  const slow = dist(false);
  assert.ok(Math.abs(slow - 165) < 1, `base speed 165 px/s, got ${slow}`);
  assert.equal(playerFood(g), 0, 'no trail without boost');
  assert.ok(Math.abs(g.run('player.mass') - 100) < 1e-9, 'no mass burned without boost');

  const fast = dist(true);
  assert.ok(Math.abs(fast - 340) < 1, `boost speed 340 px/s, got ${fast}`);
  assert.ok(Math.abs(g.run('player.mass') - 93) < 0.2, `7 mass burned per second, mass is ${g.run('player.mass')}`);
  const trail = playerFood(g);
  assert.ok(trail >= 7 && trail <= 9, `about one pellet per 0.12 s, got ${trail}`);
  assert.ok(g.run(`foods.filter(f => f.color === '${PLAYER_COLOR}').every(f => f.x < player.head.x)`), 'trail is behind the head');
});

test('boost does nothing at or below the minimum mass', () => {
  const g = start();
  g.run(`player.mass = 14; player.update(0); __place(player, 0, 0, 0); player.boosting = true; for (let i = 0; i < 60; i++) player.update(1 / 60);`);
  assert.ok(Math.abs(g.run('player.head.x') - 165) < 1);
  assert.equal(g.run('player.mass'), 14);
  assert.equal(playerFood(g), 0);
});

test('the player steers towards the input angle and boosts on input', () => {
  const g = start();
  g.run(`__place(player, 0, 0, 0); input.angle = Math.PI / 2; input.boost = true; player.mass = 100;`);
  g.advance(1);
  assert.ok(Math.abs(g.run('player.angle') - Math.PI / 2) < 0.01, 'turned to the input angle');
  assert.equal(g.run('player.boosting'), true);
});

test('touching the world edge kills, turns the snake into food and ends the game', () => {
  const g = start();
  g.run(`__place(player, WORLD_R + 5, 0, 0);`);
  g.advance(1 / 60);
  assert.equal(g.run('player.alive'), false);
  assert.equal(g.run('state'), 'dead');
  assert.equal(g.run('snakes.includes(player)'), false);
  assert.ok(playerFood(g) > 0, 'the body became food');
});

test('head into another snake\'s body: the one who hits dies, the other survives', () => {
  const g = start();
  // bot lies across the player's path: heading up, body crossing y = 0 a few px in front of the player's head
  g.run(`globalThis.__bot = snakes.find(s => s.isBot); __bot.mass = 60; __bot.update(0);
         __place(player, 0, 0, 0); __place(__bot, player.r + 6, -70, -Math.PI / 2); __bot.thinkT = 10;`);
  g.advance(1 / 60);
  assert.equal(g.run('player.alive'), false, 'player died');
  assert.equal(g.run('__bot.alive'), true, 'bot survived');
  assert.ok(playerFood(g) > 0, 'player turned into food');
  assert.equal(g.run('state'), 'dead');
});

test('a bot that hits the player\'s body dies and is replaced', () => {
  const g = start();
  g.run(`globalThis.__bot = snakes.find(s => s.isBot); __bot.mass = 60; __bot.update(0);
         player.mass = 60; player.update(0); __place(player, 0, -70, -Math.PI / 2);
         __place(__bot, -(__bot.r + 6), 0, 0); __bot.thinkT = 10;`);
  g.advance(1 / 60);
  assert.equal(g.run('__bot.alive'), false, 'bot died');
  assert.equal(g.run('player.alive'), true, 'player survived');
  assert.equal(g.run('snakes.filter(s => s.isBot).length'), 14, 'a new bot took its place');
});

test('head-on: the lighter snake dies', () => {
  for (const [botMass, playerDies] of [[100, true], [15, false]]) {
    const g = start();
    g.run(`globalThis.__bot = snakes.find(s => s.isBot); __bot.mass = ${botMass}; __bot.update(0);
           __place(player, 0, 0, 0);
           __place(__bot, player.r * 0.7 + __bot.r * 0.9 + 2, 0, Math.PI); __bot.thinkT = 10;`);
    g.advance(1 / 60);
    assert.equal(g.run('player.alive'), !playerDies, `bot mass ${botMass}: player ${playerDies ? 'dies' : 'lives'}`);
    assert.equal(g.run('__bot.alive'), playerDies, `bot mass ${botMass}: bot ${playerDies ? 'lives' : 'dies'}`);
  }
});

test('a snake does not collide with itself', () => {
  const g = start();
  // coil the player onto its own body
  g.run(`player.mass = 200; player.update(0); __place(player, 0, 0, 0); player.head.x = player.segs[40].x; player.head.y = player.segs[40].y + 1;`);
  g.advance(1 / 60);
  assert.equal(g.run('player.alive'), true);
});

test('game over shows the final length, and restart starts a fresh game', () => {
  const g = start();
  g.run(`player.mass = 57.9; __place(player, WORLD_R + 5, 0, 0);`);
  g.advance(1 / 60);
  g.flushTimers(); // the panel appears after a 700 ms timer
  const panel = g.element('panel').innerHTML;
  assert.match(panel, /Length 57\b/, 'final length is shown');
  assert.equal(g.element('overlay').classList.contains('hidden'), false, 'game-over panel is visible');
  assert.equal(g.storage.get('slither-lite-best'), '57', 'best length is stored');

  g.run(`document.getElementById('play').onclick()`);
  assert.equal(g.run('state'), 'play');
  assert.deepEqual([...g.run('[player.alive, player.mass, snakes.length, foods.length]')], [true, 20, 15, 1100]);
  assert.ok(g.element('overlay').classList.contains('hidden'));
});

test('camera follows the player and zooms out as the snake grows', () => {
  const g = start();
  g.run(`__place(player, 300, -200, 0); for (let i = 0; i < 400; i++) render(i * 16);`);
  assert.ok(Math.abs(g.run('cam.x') - 300) < 1 && Math.abs(g.run('cam.y') + 200) < 1, 'camera centred on the head');
  const z1 = g.run('cam.zoom');
  g.run(`player.mass = 2000; for (let i = 0; i < 400; i++) render(i * 16);`);
  const z2 = g.run('cam.zoom');
  assert.ok(z2 < z1 * 0.9, `zoom went from ${z1.toFixed(3)} to ${z2.toFixed(3)}`);
});

test('bots only, 3 simulated minutes: they eat, stay in the world and mostly avoid the wall', () => {
  const g = start(7);
  g.run(`snakes = snakes.filter(s => s !== player); player.alive = false; state = 'dead';
         globalThis.__wall = 0; globalThis.__deaths = 0; const __kill = kill;
         kill = function (s) { __deaths++; if (Math.hypot(s.head.x, s.head.y) > WORLD_R - s.r * 0.5) __wall++; return __kill(s); };`);
  const mass0 = g.run('snakes.reduce((a, s) => a + s.mass, 0)');
  g.advance(180);
  assert.equal(g.run('snakes.length'), 14, 'bot count is kept at 14');
  assert.ok(g.run('snakes.every(s => s.segs.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)))'), 'no NaN positions');
  assert.ok(g.run('snakes.every(s => Math.hypot(s.head.x, s.head.y) <= WORLD_R)'), 'all heads inside the world');
  const foods = g.run('foods.length');
  assert.ok(foods >= 1000 && foods <= 2750, `food count ${foods} stays within its bounds`);
  assert.ok(g.run('snakes.reduce((a, s) => a + s.mass, 0)') > mass0 * 2, 'bots found food and grew');
  assert.ok(g.run('__wall') <= 2, `wall deaths: ${g.run('__wall')} of ${g.run('__deaths')}`);
});
