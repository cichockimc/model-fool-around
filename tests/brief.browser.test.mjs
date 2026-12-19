// Brief requirements checked in a real browser. Runs for every implementation.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { modelDirs, modelFile } from './helpers/models.mjs';
import { launch, openPage } from './helpers/browser.mjs';

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

for (const model of modelDirs()) {
  for (const kind of ['desktop', 'phone']) {
    test(`${model} (${kind}): loads without errors and without network requests`, async () => {
      const { context, page, errors, external } = await openPage(browser, modelFile(model), kind);
      try {
        await page.waitForTimeout(1500);
        assert.deepEqual(errors, [], 'no page or console errors');
        assert.deepEqual(external, [], 'no requests to anything but the page itself');
      } finally { await context.close(); }
    });

    test(`${model} (${kind}): the link back to ../ is visible`, async () => {
      const { context, page } = await openPage(browser, modelFile(model), kind);
      try {
        const link = page.locator('a[href="../"]').first();
        assert.ok(await link.isVisible());
        const box = await link.boundingBox();
        const vp = page.viewportSize();
        const nearLeft = box.x < vp.width * 0.35, nearRight = box.x + box.width > vp.width * 0.65;
        const nearTop = box.y < vp.height * 0.2, nearBottom = box.y + box.height > vp.height * 0.8;
        assert.ok((nearLeft || nearRight) && (nearTop || nearBottom), `link is in a corner (box ${JSON.stringify(box)})`);
      } finally { await context.close(); }
    });

    test(`${model} (${kind}): the page does not scroll`, async () => {
      const { context, page } = await openPage(browser, modelFile(model), kind);
      try {
        const size = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, w: innerWidth, h: innerHeight }));
        assert.ok(size.sw <= size.w && size.sh <= size.h, `content ${size.sw}x${size.sh} fits the viewport ${size.w}x${size.h}`);
      } finally { await context.close(); }
    });
  }
}
