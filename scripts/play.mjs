// Plays Pantheon through the real interface: presses the buttons, clicks the map. Usage: node scripts/play.mjs <url> <outdir> <seconds>
import { SAY } from '../src/words/screen.ts';
import { chromium } from 'playwright-core';
const [url, dir, secs] = process.argv.slice(2);
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('pageerror', e => console.log('pageerror:', e.message));
const btn = n => p.getByRole('button', { name: n, exact: false }).first();
await p.goto(url);
await p.waitForTimeout(4000);
if (process.env.RIVALS) {
  await p.locator('select', { has: p.locator('option[value=both]') }).selectOption(process.env.RIVALS);
}
await btn(SAY.pantheon).click();
await p.waitForSelector('.prop', { timeout: 30000 });
await p.locator('.prop').first().click();
await btn('Speak to').click();
await p.waitForTimeout(800);
await btn(SAY.powers).click();
await btn(SAY.gotIt).click();
await btn(process.env.SPEED ?? SAY.fast).click();
const t0 = Date.now();
let n = 0;
let shots = 0;
let said = '';
while (Date.now() - t0 < +secs * 1000) {
  const s = await p.evaluate(() => {
    const E = window.elsewhen;
    const f = E.f;
    const pan = f?.pan;
    const l = f?.live;
    const m = E.m;
    if (!pan) return null;
    const me = pan.gods[0];
    const g = [...pan.gods].map(x => `${x.name} ${(x.share * 100).toFixed(0)}%`).join(', ');
    let c = -1;
    let bs = 0;
    const same = i => l.rel[i] === me.rel;
    const half = i => l.rel2[i] === me.rel;
    for (let y = 4; y < m.h - 4; y += 2) {
      for (let x = 4; x < m.w - 4; x += 2) {
        const i = y * m.w + x;
        if (!m.land[i] || same(i)) continue;
        let v = 0;
        for (let a = -3; a <= 3; a++) {
          for (let q = -3; q <= 3; q++) {
            const j = i + a * m.w + q;
            if (!m.land[j] || same(j)) continue;
            v += half(j) ? 3 : 0.4;
          }
        }
        let near = 0;
        for (const o of [-5, 5, -5 * m.w, 5 * m.w]) if (same(i + o)) near++;
        v *= 0.3 + near;
        if (v > bs) {
          bs = v;
          c = i;
        }
      }
    }
    return { y: f.year, phase: pan.phase, power: me.power, share: g, c };
  });
  if (!s) {
    await p.waitForTimeout(500);
    continue;
  }
  const line = `${s.y} ${s.phase} power ${s.power.toFixed(0)} | ${s.share}`;
  if (n % 6 === 0) console.log(line);
  said = line;
  n++;
  if (s.phase !== 'live') break;
  if (s.power >= 10 && s.c >= 0) {
    await p.evaluate(c => window.elsewhen.go(c, undefined), s.c);
    await p.waitForTimeout(900);
    const arm = p.locator('button', { hasText: 'Turn hearts' }).first();
    if ((await arm.count()) && (await arm.isEnabled())) {
      await arm.click({ timeout: 3000 }).catch(() => {});
      await p.mouse.click(530, 370);
      await p.waitForTimeout(250);
      await p.evaluate(() => window.elsewhen.power && window.elsewhen.arm(null));
    }
  }
  if (Date.now() - t0 > (shots + 1) * 25000) await p.screenshot({ path: `${dir}/play${shots++}.png` });
  await p.waitForTimeout(900);
}
await p.waitForTimeout(1200);
console.log(said);
await p.screenshot({ path: `${dir}/play_end.png` });
await b.close();
