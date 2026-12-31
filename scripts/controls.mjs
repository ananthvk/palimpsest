// Works the timeline and the speed controls the way a person does, and says what broke. Usage: node scripts/controls.mjs <url> <outdir> <wide|phone>
import { SAY } from '../src/words/screen.ts';
import { chromium } from 'playwright-core';
const [url = 'http://localhost:4173/', dir = '.shots', size = 'wide'] = process.argv.slice(2);
const phone = size === 'phone';
const b = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
const ctx = await b.newContext(
  phone
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 800 } },
);
const p = await ctx.newPage();
let bad = 0;
p.on('pageerror', e => {
  bad++;
  console.log('PAGE ERROR', e.message);
});
const say = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', what, more);
};
const get = f => p.evaluate(f);
const shot = n => p.screenshot({ path: `${dir}/${size}-${n}.png` });
const ready = () =>
  p.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 90000 });
const start = async () => {
  await p.getByLabel(SAY.seed).first().fill('77');
  await p
    .getByRole('button', { name: /Sandbox/ })
    .first()
    .click();
  await ready();
  const ok = p.getByRole('button', { name: SAY.gotIt });
  if (await ok.count()) await ok.first().click();
};
await p.goto(url);
await p.waitForTimeout(1500);
await start();
say('first speed is 8', (await get(() => window.elsewhen.wish)) === 8);

// Speed: the slider, the box, the list.
const open = async () => {
  const fold = p.locator('.speed.folded > button');
  if ((await fold.isVisible()) && !(await p.locator('.speedpop').count())) await fold.click();
};
const part = s => p.locator(phone ? `.speedpop ${s}` : `.speed.inrow ${s}`);
await open();
await part('.speedbox input').fill('0.5');
await part('.speedbox input').press('Enter');
say('typed 0.5', (await get(() => window.elsewhen.wish)) === 0.5);
await shot('speed');
await p.getByRole('button', { name: SAY.play, exact: true }).click();
const y0 = await get(() => window.elsewhen.f.year);
await p.waitForTimeout(6300);
const y1 = await get(() => window.elsewhen.f.year);
say('half a year a second', y1 - y0 >= 3 && y1 - y0 <= 5, `${y1 - y0} years in 6.3 s`);
await open();
const r = await part('input[type=range]').boundingBox();
const before = await get(() => window.elsewhen.f.year);
await p.mouse.move(r.x + r.width * 0.2, r.y + r.height / 2);
await p.mouse.down();
for (let i = 0; i < 20; i++) await p.mouse.move(r.x + r.width * (0.2 - i * 0.008), r.y + r.height / 2);
await p.mouse.up();
const slow = await get(() => [window.elsewhen.speed, window.elsewhen.f.year]);
say('slider goes below 1', slow[0] > 0 && slow[0] < 0.3, `speed ${slow[0]}`);
say('dragging the slider does not spend years', slow[1] - before <= 2, `${slow[1] - before} years`);
await get(() => window.elsewhen.arm('bless'));
say('aiming does not hurry a slow world', (await get(() => window.elsewhen.speed)) === slow[0]);
await get(() => window.elsewhen.arm(null));
await part('.speedbox select').selectOption('2');
say('picked 2 from the list', (await get(() => window.elsewhen.speed)) === 2);
await get(() => window.elsewhen.run(400));
await p.waitForFunction(() => window.elsewhen.f.year >= 3000, null, { timeout: 200000 });
await get(() => window.elsewhen.run(0));
await p.waitForTimeout(700);

// The timeline.
const c = p.locator('.timeline canvas');
const box = await c.boundingBox();
const at = f => [box.x + box.width * f, box.y + box.height * 0.6];
const year = () => get(() => Math.round(window.elsewhen.year));
const fps = await (async () => {
  if (phone) return 0;
  await p.mouse.move(...at(0.5));
  const t = Date.now();
  for (let i = 0; i < 8; i++) await p.mouse.wheel(0, -100);
  await p.waitForTimeout(300);
  return Date.now() - t;
})();
if (phone) {
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, xs) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xs.map((x, id) => ({ x, y: box.y + 60, id })),
    });
  await touch('touchStart', [180]);
  await touch('touchStart', [180, 210]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [180 - i * 14, 210 + i * 14]);
  await touch('touchEnd', []);
  await p.waitForTimeout(400);
  say('a pinch does not scrub', (await get(() => window.elsewhen.view)) === null);
}
say('zoomed in', (await p.locator('.panbar').count()) === 1, `${fps} ms`);
await shot('zoomed');
// The same place before and after another step of zoom must be the same year.
const press = async (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
await press(...at(0.42));
await p.waitForTimeout(600);
const a = await year();
if (!phone) {
  await p.mouse.wheel(0, -200);
  await p.waitForTimeout(200);
  await p.mouse.click(...at(0.42));
  await p.waitForTimeout(600);
  say('zoom holds the year under the cursor', Math.abs((await year()) - a) <= 3, `${a}, ${await year()}`);
  const from = await p.locator('.panbar i').getAttribute('style');
  await p.keyboard.down('Shift');
  await p.mouse.wheel(0, 200);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(200);
  say('shift and wheel pans', from !== (await p.locator('.panbar i').getAttribute('style')));
  const y = await year();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(200);
  say('arrow keys step', (await year()) > y, `${y} to ${await year()}`);
  // Try to find a sign and press it.
  let hit = null;
  for (let x = box.x + 20; x < box.x + box.width - 160 && !hit; x += 9) {
    await p.mouse.move(x, box.y + 27);
    if (await p.locator('.tip.news').count()) hit = x;
  }
  say('signs of events', !!hit, hit ? await p.locator('.tip.news').innerText() : '');
  await shot('sign');
  if (hit) {
    const told = +(await p.locator('.tip.news b').innerText()).replace(/\D/g, '');
    await p.mouse.click(hit, box.y + 27);
    await p.waitForTimeout(300);
    say('pressing a sign goes to its year', (await year()) === told, `${told}`);
  }
}
const bar = await p.locator('.panbar i').boundingBox();
const was = await p.locator('.panbar i').getAttribute('style');
if (phone) await p.touchscreen.tap(box.x + 30, bar.y + 4);
else {
  await p.mouse.move(bar.x + bar.width / 2, bar.y + 4);
  await p.mouse.down();
  await p.mouse.move(bar.x + bar.width / 2 - 200, bar.y + 4, { steps: 6 });
  await p.mouse.up();
}
await p.waitForTimeout(200);
say('the bar pans', was !== (await p.locator('.panbar i').getAttribute('style')));
if (phone) await p.getByRole('button', { name: SAY.wholeHistory }).click();
else await p.mouse.dblclick(...at(0.3));
await p.waitForTimeout(300);
say('back to the whole history', (await p.locator('.panbar').count()) === 0);
await get(() => window.elsewhen.scrub(null));

// Zoomed in on the present, the view goes with it.
if (!phone) {
  await c.focus();
  for (let i = 0; i < 9; i++) await p.keyboard.press('+');
  await get(() => window.elsewhen.run(30));
  await p.waitForTimeout(5000);
  await get(() => window.elsewhen.run(0));
  await p.waitForTimeout(300);
  await shot('follow');
}

// Settings: open, change, reload, still there.
if (phone) {
  await open();
  await p.getByRole('button', { name: SAY.allSettings }).click();
} else await p.getByRole('button', { name: SAY.settings, exact: true }).click();
await p.getByRole('button', { name: SAY.holdStill }).click();
await p.getByRole('button', { name: SAY.large, exact: true }).click();
await p.locator('.switch', { hasText: SAY.worldEvents }).click();
await p.waitForTimeout(300);
await shot('settings');
say('holds still', await get(() => document.documentElement.classList.contains('calm')));
await p.goto(url);
await p.reload();
await p.waitForTimeout(1500);
say('settings are kept', await get(() => document.documentElement.classList.contains('calm')));
await start();
say('speed is kept', (await get(() => window.elsewhen.wish)) === 2);
say('events stay away', (await p.locator('.events').count()) === 0);
if (phone) {
  await open();
  await p.getByRole('button', { name: SAY.allSettings }).click();
} else await p.getByRole('button', { name: SAY.settings, exact: true }).click();
await p.getByRole('button', { name: SAY.putBack }).click();
say(
  'put back',
  await get(() => window.elsewhen.wish === 8 && !document.documentElement.classList.contains('calm')),
);
await b.close();
console.log(bad ? `${bad} problems` : 'All good');
process.exit(bad ? 1 : 0);
