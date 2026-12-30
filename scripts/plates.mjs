import { chromium } from 'playwright-core';
import { build } from 'esbuild';
const [seed = '1', kind = 'earth', out = '.shots/plates.png', what = 'beasts'] = process.argv.slice(2);
const r = await build({ entryPoints: ['scripts/plates.ts'], bundle: true, write: false, format: 'iife' });
const b = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
});
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.setContent('<body></body>');
await p.addScriptTag({ content: r.outputFiles[0].text });
const t = Date.now();
await p.evaluate(([s, k, w]) => window.plates(+s, k, w), [seed, kind, what]);
console.log(Date.now() - t, 'ms');
await p.screenshot({ path: out, fullPage: true });
await b.close();
