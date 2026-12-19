// opus/index.html in a real browser: screens, input, HUD. Applies to opus/ only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { modelFile } from './helpers/models.mjs';
import { launch, openPage } from './helpers/browser.mjs';

const FILE = modelFile('opus');
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

/** Opens the page with a spy that records every string drawn with fillText. */
async function open(kind) {
  const ctx = await openPage(browser, FILE, kind);
  await ctx.page.evaluate(() => {
    window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) { window.__texts.add(String(t)); return orig.call(this, t, ...rest); };
  });
  return ctx;
}
const game = (page, expr) => page.evaluate(expr);
const overlayHidden = page => page.evaluate(() => document.getElementById('overlay').classList.contains('hidden'));

for (const kind of ['desktop', 'phone']) {
  test(`${kind}: start screen, play, game over with final length, restart`, async () => {
    const { context, page, errors } = await open(kind);
    try {
      assert.equal(await overlayHidden(page), false, 'start screen is shown');
      assert.equal(await game(page, 'state'), 'menu');
      assert.ok(await page.locator('#play').isVisible());

      await (kind === 'phone' ? page.tap('#play') : page.click('#play'));
      assert.equal(await overlayHidden(page), true);
      assert.equal(await game(page, 'state'), 'play');
      await page.waitForTimeout(500);
      assert.equal(await game(page, 'player.alive'), true);

      // end the game by putting the player past the world edge
      await game(page, 'player.mass = 42.5; player.head.x = WORLD_R + 500');
      await page.waitForFunction(() => !document.getElementById('overlay').classList.contains('hidden'), null, { timeout: 5000 });
      assert.match(await page.locator('#panel').innerText(), /Length 42\b/);

      await (kind === 'phone' ? page.tap('#play') : page.click('#play'));
      assert.equal(await game(page, 'state'), 'play');
      assert.equal(await game(page, 'player.mass'), 20);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });

  test(`${kind}: leaderboard, length and minimap are drawn during play`, async () => {
    const { context, page } = await open(kind);
    try {
      await (kind === 'phone' ? page.tap('#play') : page.click('#play'));
      await page.waitForTimeout(600);
      const texts = await page.evaluate(() => [...window.__texts]);
      assert.ok(texts.includes('Leaderboard'), 'leaderboard heading');
      const rows = texts.filter(t => /^\d+\. .+ \d+$/.test(t));
      assert.ok(rows.length >= 5, `leaderboard rows drawn: ${rows.length}`);
      assert.ok(texts.some(t => /^Length \d+$/.test(t)), 'length readout');

      // minimap: its red outline is drawn where the page's own layout formula puts it
      const px = await page.evaluate(() => {
        const R = Math.min(56, Math.min(vw, vh) * 0.09), cx = vw - R - 16;
        const cy = vh - R - (document.body.classList.contains('touch') ? 130 : 16);
        const c = document.getElementById('c'), d = c.getContext('2d').getImageData(Math.round((cx - R) * dpr), Math.round(cy * dpr), 1, 1).data;
        return [d[0], d[1], d[2]];
      });
      assert.ok(px[0] > 90 && px[0] > px[1] * 1.5 && px[0] > px[2] * 1.5, `minimap outline pixel is reddish, got rgb(${px})`);
    } finally { await context.close(); }
  });
}

test('desktop: mouse steers, mouse button and Space boost', async () => {
  const { context, page } = await open('desktop');
  try {
    await page.click('#play');
    const { width, height } = page.viewportSize();
    await page.mouse.move(width / 2 + 200, height / 2);
    assert.ok(Math.abs(await game(page, 'input.angle')) < 0.01, 'pointer to the right: angle 0');
    await page.mouse.move(width / 2, height / 2 + 200);
    assert.ok(Math.abs(await game(page, 'input.angle') - Math.PI / 2) < 0.01, 'pointer below: angle pi/2');

    assert.equal(await game(page, 'input.boost'), false);
    await page.mouse.down();
    assert.equal(await game(page, 'input.boost'), true, 'mouse button boosts');
    await page.mouse.up();
    assert.equal(await game(page, 'input.boost'), false);

    await page.keyboard.down('Space');
    assert.equal(await game(page, 'input.boost'), true, 'Space boosts');
    await page.keyboard.up('Space');
    assert.equal(await game(page, 'input.boost'), false);

    assert.equal(await page.locator('#boostBtn').isVisible(), false, 'no on-screen button with a mouse');
  } finally { await context.close(); }
});

test('phone: finger steers, on-screen BOOST button boosts', async () => {
  const { context, page } = await open('phone');
  try {
    await page.tap('#play');
    const btn = page.locator('#boostBtn');
    assert.ok(await btn.isVisible(), 'BOOST button is shown on touch');
    const { width, height } = page.viewportSize();
    const box = await btn.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, 'button is fully on screen in portrait');

    await page.touchscreen.tap(width / 2 - 100, height / 2);
    assert.ok(Math.abs(Math.abs(await game(page, 'input.angle')) - Math.PI) < 0.01, 'tap to the left: angle pi');
    assert.equal(await game(page, 'input.boost'), false, 'a tap on the canvas does not boost');

    await btn.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 2 });
    assert.equal(await game(page, 'input.boost'), true, 'holding BOOST boosts');
    await btn.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 2 });
    assert.equal(await game(page, 'input.boost'), false);
  } finally { await context.close(); }
});
