// Plays a world by a list of steps in a real browser. Needs `npx vite preview --port 4173`.
// node scripts/steps.mjs <d|p> <year, or - to stay on the title> <settings as JSON> <mode> steps...
// Steps: e:js  c:text of a button to press  s:name takes a picture  w:ms waits  k:x,y presses  h:x,y,delta turns the wheel
import { chromium } from 'playwright-core';
const [vp, year, cfg, mode, ...steps] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext(vp === 'p' ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); p.setDefaultTimeout(15000);
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 300)); });
await p.addInitScript(() => { for (const m of ['sandbox', 'oracle', 'pantheon', 'gods']) localStorage.setItem('elsewhen-hint-' + m, '1'); });
if (process.env.NOGL) await p.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : o.call(this, k, ...a); }; });
if (process.env.OWN) await p.addInitScript(o => localStorage.setItem('elsewhen-settings', o), process.env.OWN);
await p.goto('http://localhost:' + (process.env.PORT ?? 4173)); await p.waitForFunction(() => window.elsewhen?.f); await p.waitForTimeout(600);
if (year !== '-') { await p.evaluate(([y, cfg, mode]) => window.elsewhen.start({ v: 1, cfg: { seed: 7, w: 132, h: 82, shape: 'continents', land: 0.38, ...cfg }, acts: [], year: y, mode }, 'play'), [+year, JSON.parse(cfg || '{}'), mode || 'sandbox']);
await p.waitForTimeout(500); await p.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 170000 }); await p.waitForTimeout(900); }
for (const s of steps) { const a = s.slice(2); try { if (s[0] === 'e') { const r = await p.evaluate(a); if (r !== undefined) console.log(JSON.stringify(r).slice(0, 1500)); } else if (s[0] === 'c') await p.getByRole('button', { name: a }).first().click(); else if (s[0] === 't') await p.getByText(a).first().click(); else if (s[0] === 's') { await p.waitForTimeout(700); await p.screenshot({ path: `.shots/${a}.png` }); } else if (s[0] === 'w') await p.waitForTimeout(+a); else if (s[0] === 'k') { const [x, y] = a.split(',').map(Number); await p.mouse.click(x, y); } else if (s[0] === 'h') { const [x, y, d] = a.split(',').map(Number); await p.mouse.move(x, y); await p.mouse.wheel(0, d); } } catch (e) { console.log('STEP', s, e.message.slice(0, 200)); } }
await b.close();
