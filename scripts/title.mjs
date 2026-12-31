// Starts a way to play from the title page on a phone, as a player would, then presses buttons and takes a picture after each.
// Worlds started by a script skip the title page, and hid a freeze in year 0 once. Needs `npx vite preview --port 4173`.
// node scripts/title.mjs <text of the world's button> <text of the mode's button> [text of a button | #seconds to wait | >js] ...
import { SAY } from '../src/words/screen.ts';
import { openBrowser, tellErrors } from './browser.mjs';
const b = await openBrowser();
const c = await b.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
});
const p = await c.newPage();
p.setDefaultTimeout(60000);
tellErrors(p);
await p.goto('http://localhost:4173');
await p.waitForFunction(() => window.elsewhen);
await p.waitForTimeout(800);
await p
  .locator('button', { hasText: process.argv[2] || 'Fantasy' })
  .first()
  .click();
await p.waitForTimeout(400);
await p
  .locator('button', { hasText: process.argv[3] || SAY.pantheon })
  .first()
  .click();
await p.waitForFunction(() => window.elsewhen.screen === 'play' && !window.elsewhen.progress, null, {
  timeout: 120000,
});
await p.waitForTimeout(1500);
let n = 0;
const shot = async () => {
  await p.waitForTimeout(700);
  await p.screenshot({ path: `.shots/title${n++}.png` });
  console.log(
    n - 1,
    (
      await p.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter(b => b.offsetParent)
          .map(b => b.textContent.trim().slice(0, 28)),
      )
    )
      .join(' | ')
      .slice(0, 900),
  );
};
await p
  .locator('button', { hasText: SAY.gotIt })
  .first()
  .click({ timeout: 1500 })
  .catch(() => {});
await shot();
for (const step of process.argv.slice(4)) {
  try {
    if (step[0] === '#') await p.waitForTimeout(+step.slice(1) * 1000);
    else if (step[0] === '>') await p.evaluate(step.slice(1));
    else await p.locator('button', { hasText: step }).first().click({ timeout: 4000 });
  } catch {
    console.log('no', step);
  }
  await shot();
}
await b.close();
