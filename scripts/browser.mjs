// Opens the Chrome that the browser scripts look through. Not run by itself.
// Set CHROME=/path/to/chrome when yours is not where most Linux machines have it.
import { chromium } from 'playwright-core';
import { SAY } from '../src/words/screen.ts';

/** Lets a machine without a graphics card draw the map. */
const DRAWS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
];

/** Starts Chrome. Pages that only show flat pictures can do without the graphics. */
export const openBrowser = (graphics = true) =>
  chromium.launch({
    executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
    args: ['--no-sandbox', ...(graphics ? DRAWS : [])],
  });

/** Prints every error of a page. */
export const tellErrors = page => page.on('pageerror', e => console.log('PAGE ERROR', e.message));

/** What the title page calls each kind of world, and each way to play. */
const KINDS = { earth: /^Earth$/, magic: /magic/, wild: /nothing/ };
const MODES = { sandbox: SAY.sandbox, pantheon: SAY.pantheon, oracle: SAY.oracle };

/** Waits until a world is there and nothing is being worked out. */
export const worldReady = page =>
  page.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 90000 });

/** Starts a world on the title page, the way a person does. */
export async function startWorld(page, { kind, mode = 'sandbox', seed = '77' }) {
  if (kind) await page.getByRole('radio', { name: KINDS[kind] }).click();
  // The seed is folded away among the finer points.
  await page.locator('details.finer').evaluate(fold => (fold.open = true));
  await page.getByLabel(SAY.seed).first().fill(String(seed));
  await page.locator('button.big', { hasText: MODES[mode] }).first().click();
  await worldReady(page);
}
