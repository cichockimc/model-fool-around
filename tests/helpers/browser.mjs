// Launches Chromium through Playwright. Set PW_EXECUTABLE to use an installed Chrome
// instead of the browser that `npx playwright install chromium` downloads.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

export const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

export async function launch() {
  return chromium.launch({
    executablePath: process.env.PW_EXECUTABLE || undefined,
    args: ['--no-sandbox'],
  });
}

/** Opens `file` and records page errors, console errors and every request that is not file://. */
export async function openPage(browser, file, kind) {
  const context = await browser.newContext(VIEWPORTS[kind]);
  const page = await context.newPage();
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) external.push(r.url()); });
  await page.goto(pathToFileURL(file).href);
  return { context, page, errors, external };
}
