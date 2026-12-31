// Records the short films behind the first page, from the game itself. Needs `npx vite preview --port 4173` and ffmpeg.
// node scripts/clips.mjs [name of a shot, or nothing for all] [seconds, for a trial, or `cut`]
//
// The page is given a clock of its own that only moves when a frame has been photographed, so a slow machine records as
// smoothly as a fast one. Years are let through one by one in the same way. After a change to how the map looks, run it again.
import { MAPS } from './setup.ts';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const FPS = 30;
const SECONDS = 20;
/** Whole films are taken in this size, and cut to a narrow one for phones. */
const WIDE = [1920, 1080];
/** Points are drawn finer than one each, which makes a film of 2560 by 1440. */
const SHARP = 4 / 3;
/** Zoom is in points for one province, for a page as wide as WIDE. `years` pass in one second of the film. */
const SHOTS = [
  {
    name: 'ages',
    cfg: { seed: 7 },
    year: 700,
    years: 9,
    mode: 'live',
    from: [0.5, 0.5, 17],
    to: [0.52, 0.48, 19],
  },
  {
    name: 'river',
    cfg: { seed: 12 },
    year: 1500,
    years: 2,
    mode: 'live',
    town: true,
    from: [0, 0, 44],
    to: [3, -1.5, 36],
  },
  {
    name: 'lights',
    cfg: { seed: 3 },
    year: 1950,
    years: 6,
    mode: 'night',
    from: [0.5, 0.5, 18],
    to: [0.47, 0.5, 21],
  },
  {
    name: 'magic',
    cfg: { seed: 5, nature: 'magic' },
    year: 1400,
    years: 3,
    mode: 'live',
    town: true,
    from: [0, 0, 38],
    to: [-3, 1.5, 46],
  },
];
const ease = t => t * t * (3 - 2 * t);
const [only, seconds] = process.argv.slice(2);
const out = 'public/clips';
mkdirSync(out, { recursive: true });

const run = (args, wait = true) => {
  const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
  return wait
    ? new Promise((done, fail) => f.on('exit', code => (code ? fail(new Error(`ffmpeg ${code}`)) : done())))
    : f;
};
async function record(browser, shot) {
  const page = await browser.newPage({
    viewport: { width: WIDE[0], height: WIDE[1] },
    deviceScaleFactor: SHARP,
  });
  page.on('pageerror', e => console.log('page:', e.message));
  await page.addInitScript(() => {
    for (const m of ['sandbox', 'oracle', 'pantheon', 'gods']) {
      localStorage.setItem(`elsewhen-hint-${m}`, '1');
    }
    const waiting = new Map();
    let [now, id] = [1000, 0];
    const real = performance.now.bind(performance);
    let held = false;
    const paint = window.requestAnimationFrame.bind(window);
    performance.now = () => (held ? now : real());
    window.requestAnimationFrame = f => (held ? (waiting.set(++id, f), id) : paint(f));
    window.hold = () => {
      now = real();
      held = true;
    };
    window.tick = ms => {
      now += ms;
      const all = [...waiting.values()];
      waiting.clear();
      for (const f of all) f(now);
    };
  });
  await page.goto('http://localhost:4173');
  await page.waitForFunction(() => window.elsewhen);
  const map = { ...MAPS.score, ...shot.cfg };
  await page.evaluate(
    ([cfg, year]) => window.elsewhen.start({ v: 1, cfg, acts: [], year, mode: 'sandbox' }, 'play'),
    [map, shot.year],
  );
  await page.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 300000 });
  await page.addStyleTag({
    content: '.app > *:not(.map) { display: none !important; } .app .map { inset: 0 !important; }',
  });
  const centre = await page.evaluate(
    ([mode, town]) => {
      const E = window.elsewhen;
      E.setMode(mode);
      if (!town) return [0, 0];
      // The largest town that has a coast or some country around it is what one would point a camera at.
      const c = [...E.cities.values()].filter(q => !q.dead).sort((a, b) => b.pop - a.pop)[0];
      return [E.m.sx[c.cell], E.m.sy[c.cell]];
    },
    [shot.mode, shot.town],
  );
  const where = t => {
    const [a, b] = [shot.from, shot.to];
    const mix = i => a[i] + (b[i] - a[i]) * ease(t);
    return shot.town
      ? [centre[0] + mix(0), centre[1] + mix(1), mix(2)]
      : [mix(0) * map.w, mix(1) * map.h, mix(2)];
  };
  const look = at => page.evaluate(([x, y, z]) => Object.assign(window.elsewhenCam, { x, y, z }), at);
  await look(where(0));
  await page.waitForTimeout(4000);
  await page.evaluate(() => window.hold());
  // The sheets of the map are drawn one after the other. Some frames pass before they agree on where the camera is.
  for (let i = 0; i < 12; i++) await page.evaluate(() => window.tick(100));
  const film = `/tmp/${shot.name}.mkv`;
  const f = run(
    [
      '-f',
      'image2pipe',
      '-framerate',
      String(FPS),
      '-c:v',
      'mjpeg',
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-crf',
      '12',
      '-preset',
      'veryfast',
      film,
    ],
    false,
  );
  const n = Math.round((seconds ?? SECONDS) * FPS);
  let year = await page.evaluate(() => window.elsewhen.f.year);
  const first = year;
  const began = Date.now();
  for (let i = 0; i < n; i++) {
    const due = first + Math.floor((i * shot.years) / FPS);
    if (due > year) {
      year = due;
      // Pressing play lets one year pass at once. The next one would take minutes, so nothing runs ahead of the camera.
      await page.evaluate(() => {
        window.elsewhen.run(0);
        window.elsewhen.run(0.001);
      });
      await page.waitForFunction(y => window.elsewhen.f.year >= y, due, { polling: 20 });
    }
    await look(where(i / n));
    await page.evaluate(ms => window.tick(ms), 1000 / FPS);
    const picture = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!f.stdin.write(picture)) await new Promise(r => f.stdin.once('drain', r));
    if (i % 60 === 0) {
      console.log(shot.name, i, 'of', n, `${((Date.now() - began) / (i + 1)).toFixed(0)} ms a frame`);
    }
  }
  f.stdin.end();
  await new Promise(r => f.on('exit', r));
  await page.close();
  await cut(shot.name, film);
}
/** The large film for screens, an older format for browsers that cannot read it, a narrow one for phones, and a still of each. */
async function cut(name, film) {
  const old = ['-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an'];
  const narrow = 'crop=ih*9/16:ih,scale=720:-2';
  await run([
    '-i',
    film,
    '-c:v',
    'libsvtav1',
    '-preset',
    '8',
    '-crf',
    '61',
    '-pix_fmt',
    'yuv420p10le',
    '-g',
    '300',
    '-an',
    `${out}/${name}.webm`,
  ]);
  await run(['-i', film, '-vf', 'scale=1920:-2', ...old, '-crf', '30', `${out}/${name}.mp4`]);
  await run(['-i', film, '-vf', narrow, ...old, '-crf', '29', `${out}/${name}-tall.mp4`]);
  await run(['-i', film, '-vf', 'scale=1920:-2', '-frames:v', '1', '-q:v', '6', `${out}/${name}.jpg`]);
  await run(['-i', film, '-vf', narrow, '-frames:v', '1', '-q:v', '6', `${out}/${name}-tall.jpg`]);
}
// `cut` as the second word only packs a film again that was taken before.
if (seconds === 'cut') {
  await cut(only, `/tmp/${only}.mkv`);
  process.exit();
}
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ??
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
for (const shot of SHOTS.filter(s => !only || s.name === only)) await record(browser, shot);
await browser.close();
