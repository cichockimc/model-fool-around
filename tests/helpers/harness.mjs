// Runs the inline <script> of an implementation in Node, with a stubbed DOM and a seeded
// Math.random, so game logic can be tested without a browser.
//
// Nothing in the game code is modified. Top-level `let`/`const`/`class` of the script stay
// reachable through `game.run('<expression>')`, which evaluates in the same global scope.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fakeElement() {
  const classes = new Set();
  const noop = () => {};
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
  return {
    innerHTML: '', style: {}, onclick: null, width: 0, height: 0,
    addEventListener: noop, getContext: () => ctx,
    classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) },
  };
}

export function loadGame(file, { seed = 1, width = 1280, height = 720 } = {}) {
  const html = readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  if (scripts.length !== 1) throw new Error(`expected exactly one inline <script> in ${file}, found ${scripts.length}`);

  const elements = new Map();
  const el = id => { if (!elements.has(id)) elements.set(id, fakeElement()); return elements.get(id); };
  const timers = [];
  const seededMath = {};
  for (const k of Object.getOwnPropertyNames(Math)) Object.defineProperty(seededMath, k, { value: Math[k], writable: true, enumerable: false, configurable: true });
  seededMath.random = mulberry32(seed);
  const storage = new Map();

  const window = { addEventListener() {}, innerWidth: width, innerHeight: height, devicePixelRatio: 1 };
  const sandbox = {
    window, Math: seededMath, console,
    document: { getElementById: el, body: el('<body>') },
    matchMedia: () => ({ matches: false }),
    performance: { now: () => 0 },
    requestAnimationFrame() {},
    // Timers are queued, never run on their own. Call flushTimers() to run what is pending.
    setTimeout: fn => { timers.push(fn); return timers.length; },
    localStorage: { getItem: k => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)) },
  };
  vm.createContext(sandbox);
  vm.runInContext(scripts[0], sandbox, { filename: file });

  const run = code => vm.runInContext(code, sandbox);
  return {
    run,
    element: el,
    storage,
    flushTimers() { const pending = timers.splice(0); for (const fn of pending) fn(); },
    /** Advance the simulation by `seconds` at 60 Hz. */
    advance(seconds) { run(`for (let __i = 0; __i < ${Math.round(seconds * 60)}; __i++) step(1 / 60);`); },
  };
}
