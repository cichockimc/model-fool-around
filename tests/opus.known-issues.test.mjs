// Problems found in reviews/fable-on-opus.md, written as tests.
// They are marked `todo`: they run and are reported, but do not fail the suite
// while the implementation is unfixed. Remove `todo` once a problem is fixed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelFile } from './helpers/models.mjs';
import { loadGame } from './helpers/harness.mjs';

const FILE = modelFile('opus');

test('review 1: fewer than 5% of bots die within a second of spawning (10 simulated minutes)', { todo: 'bots respawn without checking for free space' }, () => {
  const g = loadGame(FILE, { seed: 7 });
  g.run(`document.getElementById('play').onclick(); snakes = snakes.filter(s => s !== player); player.alive = false; state = 'dead';
         globalThis.__t = 0; globalThis.__deaths = 0; globalThis.__spawnDeaths = 0;
         const __kill = kill, __spawn = spawnBot;
         spawnBot = function () { __spawn(); snakes[snakes.length - 1].__born = __t; };
         kill = function (s) { __deaths++; if (s.__born !== undefined && __t - s.__born < 1) __spawnDeaths++; return __kill(s); };
         for (let i = 0; i < 10 * 60 * 60; i++) { __t = i / 60; step(1 / 60); }`);
  const deaths = g.run('__deaths'), spawnDeaths = g.run('__spawnDeaths');
  assert.ok(deaths > 0);
  assert.ok(spawnDeaths / deaths < 0.05, `${spawnDeaths} of ${deaths} deaths happened within 1 s of spawning`);
});

test('review 2: a snake keeps getting longer above mass 765', { todo: 'segment count is capped at 700' }, () => {
  const g = loadGame(FILE, { seed: 1 });
  const len = m => g.run(`(() => { const s = new Snake(0, 0, '#fff', 't', true); s.mass = ${m}; s.update(0); return s.segs.length; })()`);
  assert.ok(len(3000) > len(765), `segments at mass 765: ${len(765)}, at mass 3000: ${len(3000)}`);
});
