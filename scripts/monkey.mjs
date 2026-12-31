// Somebody who presses everything. Starts a game from the title page, then clicks buttons, links and the map at random, and
// reports what no player should ever see: errors, "undefined", raw marks of the text engine, words that stick out of their
// box, a page wider than the screen. Usage:
// node scripts/monkey.mjs <url> [mode, part of its name] [wide|phone] [presses=150] [seed=1] [--world name] [--open button]
// --world picks a world on the title page, such as "Middle-earth". --open presses a button first and comes back to it, so
// that most presses fall on that page: --open Lives. The mode "Build a world" presses in the world builder.
import { SAY } from '../src/words/screen.ts';
import { openBrowser } from './browser.mjs';

const args = process.argv.slice(2);
/** Takes a named option out of the arguments. */
function option(name) {
  const at = args.indexOf(name);
  return at < 0 ? '' : args.splice(at, 2)[1];
}
const [world, open] = [option('--world'), option('--open')];
const [url = 'http://localhost:4173/', mode = SAY.sandbox, size = 'wide', presses = '150', seed = '1'] =
  args;
const phone = size === 'phone';
const browser = await openBrowser();
const context = await browser.newContext(
  phone
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }
    : { viewport: { width: 1280, height: 800 } },
);
const page = await context.newPage();
page.setDefaultTimeout(4000);

const wrong = new Map();
let last = 'the title page';
function tell(what) {
  const it = wrong.get(what) ?? { n: 0, where: last };
  it.n++;
  wrong.set(what, it);
}
page.on('pageerror', e => tell(`error: ${e.message.slice(0, 200)}`));
page.on('console', m => {
  if (m.type() === 'error') tell(`console: ${m.text().slice(0, 200)}`);
});
page.on('dialog', d => d.dismiss());

let state = Number(seed);
/** A whole number below n. The same seed presses the same things. */
function dice(n) {
  state = (state * 48271) % 2147483647;
  return state % n;
}
/** Words and boxes that are wrong wherever they stand. */
function look() {
  const out = [];
  const signs = ['undefined', 'NaN', '[object', '[[', ']]', 'Infinity', ' ,', ' .'];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent;
    if (!n.parentElement?.offsetParent) continue;
    for (const s of signs) {
      const at = text.indexOf(s);
      if (at > 0 || (at === 0 && s.length > 2)) {
        out.push(`text: ${text.slice(Math.max(0, at - 40), at + 40)}`);
      }
    }
  }
  for (const e of document.querySelectorAll('button, h1, h2, h3, dd')) {
    const r = e.getBoundingClientRect();
    const shown = r.width && r.left < innerWidth && r.top < innerHeight && r.bottom > 0;
    if (
      shown &&
      e.clientWidth &&
      e.scrollWidth > e.clientWidth + 3 &&
      getComputedStyle(e).overflow === 'visible'
    ) {
      out.push(`sticks out: ${e.textContent.slice(0, 50)}`);
    }
  }
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 2) out.push(`the page is wider than the screen by ${wide}`);
  return out;
}
/** Things a monkey must not press, because they leave the game or make files. */
const NOT =
  /download|export|save|share|copy|leave|title|new world|delete|forget|record|film|full screen|file/i;

await page.goto(url);
await page.waitForFunction(() => window.elsewhen);
await page.waitForTimeout(1000);
if (world) await page.locator('button', { hasText: world }).first().click();
await page
  .getByRole('button', { name: new RegExp(mode, 'i') })
  .first()
  .click();
await page.waitForTimeout(3000);

for (let k = 0; k < Number(presses); k++) {
  await page.waitForTimeout(200);
  if (open && k % 12 === 0) {
    await page.keyboard.press('Escape');
    const door = page.getByRole('button', { name: open }).first();
    await door.click({ timeout: 1500 }).catch(() => tell(`cannot open ${open}`));
  }
  const roll = dice(10);
  try {
    if (roll < 7) {
      const all = await page.$$('button:visible:enabled, [role=radio]:visible, summary:visible');
      const e = all[dice(Math.max(1, all.length))];
      const name = e
        ? ((await e.getAttribute('aria-label')) || (await e.innerText())).trim().slice(0, 60)
        : '';
      if (e && !NOT.test(name)) {
        last = name;
        await e.click({ timeout: 1200 });
      }
    } else if (roll < 9) {
      const x = phone ? 30 + dice(330) : 320 + dice(560);
      const y = phone ? 200 + dice(300) : 150 + dice(420);
      last = `the map at ${x}, ${y}`;
      await page.mouse.click(x, y);
    } else {
      last = 'the wheel';
      await page.mouse.move(phone ? 200 : 640, 400);
      await page.mouse.wheel(0, dice(2) ? 400 : -400);
    }
  } catch {
    // Covered by something, or gone. A player would press something else.
  }
  for (const bad of await page.evaluate(look)) tell(bad);
  // Now and then it lets go of whatever is open and lets time run.
  if (k % 15 === 14 && !/build/i.test(mode)) {
    await page.keyboard.press('Escape');
    const play = page.getByRole('button', { name: /^(Play|Go on|Continue)/ }).first();
    await play.click({ timeout: 800 }).catch(() => undefined);
  }
}
const year = await page.evaluate(() => window.elsewhen.f?.year ?? -1);
await page.screenshot({ path: `/tmp/monkey-${mode.split(' ')[0]}-${size}.png` });
console.log(`${mode}, ${size}: ${presses} presses, year ${year}`);
for (const [what, q] of [...wrong].sort((a, b) => b[1].n - a[1].n)) {
  console.log(`  ${q.n} times, first after "${q.where}": ${what}`);
}
if (!wrong.size) console.log('  nothing wrong');
await browser.close();
