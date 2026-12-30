// Drives the built game in a real browser and saves screenshots. Usage: node scripts/shot.mjs <url> <outdir> <script>
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [url, dir, plan] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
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
const [vw, vh] = (process.env.VP ?? '1440x900').split('x').map(Number);
const p = await b.newPage({ viewport: { width: vw, height: vh }, hasTouch: vw < 700 });
p.on('console', m => {
  if (m.type() === 'error') console.log('console:', m.text());
});
p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto(url);
for (const s of plan
  .split(';')
  .map(x => x.trim())
  .filter(Boolean)) {
  const [c, ...r] = s.split(' ');
  const a = r.join(' ');
  if (c === 'wait') await p.waitForTimeout(+a);
  else if (c === 'click') {
    await p.getByRole('button', { name: a, exact: false }).first().click({ timeout: 8000 });
  } else if (c === 'at') {
    const [x, y] = a.split(',').map(Number);
    await p.mouse.click(x, y);
  } else if (c === 'wheel') {
    const [x, y, d] = a.split(',').map(Number);
    await p.mouse.move(x, y);
    await p.mouse.wheel(0, d);
  } else if (c === 'shot') {
    await p.screenshot({ path: `${dir}/${a}.png` });
  } else if (c === 'eval') console.log(JSON.stringify(await p.evaluate(a)));
  else if (c === 'year') {
    const t = +a;
    await p.waitForFunction(
      t => {
        const e = document.querySelector('.year b');
        return e && +e.textContent.replace(/\D/g, '') >= t;
      },
      t,
      { timeout: 90000 },
    );
  }
}
await b.close();
