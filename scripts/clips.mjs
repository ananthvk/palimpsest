// Records the short films behind the first page, from the game itself. Needs `npx vite preview --port 4173` and ffmpeg.
// node scripts/clips.mjs [name of a shot, or nothing for all] [seconds, for a trial that stays in /tmp, or `cut` to pack a film again]
// node scripts/clips.mjs peek '{"cfg":{"seed":7},"year":300,…}' out.jpg     one picture of a shot, to look for a good one
//
// The page is given a clock of its own that only moves when a frame has been photographed, so a slow machine records as
// smoothly as a fast one. The camera glides at one even speed. Every shot is taken twice, with the same camera and the
// same clock: one take shows every other change of the world, the other take the changes in between. The film fades from
// one to the other and back, so borders, towns and names melt into the next ones and never jump.
// After a change to how the map looks, run it again.
import { MAPS } from './setup.ts';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const FPS = 30;
const SECONDS = 20;
/** Whole films are taken in this size, and cut to a narrow one for phones. */
const WIDE = [1920, 1080];
/** Points are drawn finer than one each, which makes a film of 2560 by 1440. */
const SHARP = 4 / 3;
/**
 * `from` and `to` are the place in the middle, as a part of the whole map, and the zoom in points for one province, for a
 * page as wide as WIDE. The world changes every `every` seconds, by `leap` years at once. `off` are switches from
 * src/ui/settings.ts that would crowd the picture.
 */
const SHOTS = [
  {
    // Mountains, woods and a lake with herds, birds and the first camps. Nobody has a realm yet.
    name: 'wilds',
    cfg: { seed: 12 },
    year: 60,
    every: 2.5,
    leap: 2,
    mode: 'land',
    off: ['seanames', 'figures'],
    from: [0.4, 0.5, 38],
    to: [0.45, 0.52, 40],
  },
  {
    // The first realms spread over a continent. Little is drawn on them, so the years may pass quickly.
    name: 'ages',
    cfg: { seed: 7 },
    year: 500,
    every: 1.5,
    leap: 6,
    mode: 'live',
    off: ['figures'],
    from: [0.5, 0.5, 17],
    to: [0.52, 0.48, 18],
  },
  {
    // The lights of the night, from hearths to the first electric lamps.
    name: 'lights',
    cfg: { seed: 3 },
    year: 1750,
    every: 1.25,
    leap: 8,
    mode: 'night',
    from: [0.52, 0.5, 18],
    to: [0.55, 0.48, 19],
  },
  {
    name: 'magic',
    cfg: { seed: 5, nature: 'magic' },
    year: 300,
    every: 2,
    leap: 3,
    mode: 'live',
    off: ['figures'],
    from: [0.4, 0.6, 29],
    to: [0.43, 0.57, 30.5],
  },
];
const [only, seconds, picture] = process.argv.slice(2);
const out = 'public/clips';
mkdirSync(out, { recursive: true });

const start = args =>
  spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
const ended = film =>
  new Promise((done, fail) => film.on('exit', code => (code ? fail(new Error(`ffmpeg ${code}`)) : done())));
const run = args => ended(start(args));

/** Runs in the page before anything else: a clock that can be held and moved on by hand. */
function clockwork() {
  const waiting = new Map();
  let [now, id] = [0, 0];
  const real = performance.now.bind(performance);
  let held = false;
  const paint = window.requestAnimationFrame.bind(window);
  performance.now = () => (held ? now : real());
  window.requestAnimationFrame = f => (held ? (waiting.set(++id, f), id) : paint(f));
  // Both takes begin at the same moment, so that waves and ships are in the same place in both.
  window.hold = () => {
    now = 1e7;
    held = true;
  };
  window.tick = ms => {
    now += ms;
    const all = [...waiting.values()];
    waiting.clear();
    for (const f of all) f(now);
  };
}
/** Opens the world of a shot with nothing but the map on the page, the clock held and the camera in its first place. */
async function open(browser, shot) {
  const page = await browser.newPage({ viewport: { width: WIDE[0], height: WIDE[1] } });
  page.on('pageerror', e => console.log('page:', e.message));
  await page.addInitScript(clockwork);
  // Only the map is told that the screen is finer. Were it true, the browser would take ten times as long for a picture.
  await page.addInitScript(
    sharp => Object.defineProperty(window, 'devicePixelRatio', { value: sharp }),
    SHARP,
  );
  await page.addInitScript(off => {
    for (const m of ['sandbox', 'oracle', 'pantheon', 'gods']) {
      localStorage.setItem(`elsewhen-hint-${m}`, '1');
    }
    const own = Object.fromEntries(off.map(k => [k, false]));
    localStorage.setItem('elsewhen-settings', JSON.stringify({ look: 'rich', own }));
  }, shot.off ?? []);
  await page.goto('http://localhost:4173');
  await page.waitForFunction(() => window.elsewhen);
  const cfg = { ...MAPS.score, ...shot.cfg };
  // The land is drawn once, as finely as the film will show it, and then only moved. That takes a tenth of the time.
  const fine = Math.ceil(Math.max(shot.from[2], shot.to[2]) * SHARP);
  await page.evaluate(fine => Object.assign(window.elsewhenFilm, { fine }), fine);
  await page.evaluate(
    ([cfg, year]) => window.elsewhen.start({ v: 1, cfg, acts: [], year, mode: 'sandbox' }, 'play'),
    [cfg, shot.year],
  );
  await page.waitForFunction(() => window.elsewhen.f && !window.elsewhen.progress, null, { timeout: 300000 });
  await page.addStyleTag({
    content: '.app > *:not(.map) { display: none !important; } .app .map { inset: 0 !important; }',
  });
  await page.evaluate(mode => window.elsewhen.setMode(mode), shot.mode);
  await look(page, shot, 0);
  await page.waitForTimeout(4000);
  await page.evaluate(() => window.hold());
  // The sheets of the map are drawn one after the other. Some frames pass before they agree on where the camera is.
  for (let i = 0; i < 12; i++) await page.evaluate(() => window.tick(100));
  return page;
}
/** Points the camera. It never speeds up or slows down, because a film fades in and out while it is still moving. */
async function look(page, shot, t) {
  const { from, to, cfg } = shot;
  const map = { ...MAPS.score, ...cfg };
  const mix = i => from[i] + (to[i] - from[i]) * t;
  await page.evaluate(
    ([x, y, z]) => Object.assign(window.elsewhenCam, { x, y, z }),
    [mix(0) * map.w, mix(1) * map.h, from[2] * (to[2] / from[2]) ** t],
  );
}
/** Moves the clock on and gives back what the map shows then, all its sheets on top of each other. */
async function photograph(page, ms) {
  const picture = await page.evaluate(ms => {
    window.tick(ms);
    const sheets = [...document.querySelectorAll('.map canvas')].filter(c => !c.hidden);
    const all = (window.sheet ??= document.createElement('canvas'));
    const { width, height } = sheets[0];
    if (all.width !== width) Object.assign(all, { width, height });
    const g = all.getContext('2d');
    for (const c of sheets) g.drawImage(c, 0, 0, width, height);
    return all.toDataURL('image/jpeg', 0.95);
  }, ms);
  return Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64');
}
/** Lets the world of a page go on to a year. */
async function reach(page, year) {
  for (;;) {
    const now = await page.evaluate(() => window.elsewhen.f.year);
    if (now >= year) return;
    // Pressing play lets one year pass at once. The next one would take minutes, so nothing runs ahead of the camera.
    await page.evaluate(() => {
      window.elsewhen.run(0);
      window.elsewhen.run(0.001);
    });
    await page.waitForFunction(y => window.elsewhen.f.year > y, now, { polling: 10 });
  }
}
/** Which change of the world a take shows during a span between two changes. A take only changes while it cannot be seen. */
const shown = (take, span) => (take === 0 ? 2 * Math.ceil(span / 2) : 2 * Math.floor(span / 2) + 1);

async function record(shot, take) {
  const browser = await launch();
  const page = await open(browser, shot);
  const film = start(
    `-f image2pipe -framerate ${FPS} -c:v mjpeg -i - -c:v libx264 -crf 10 -preset veryfast /tmp/${shot.name}-${take}.mkv`.split(
      ' ',
    ),
  );
  const done = ended(film);
  const n = Math.round((seconds ?? SECONDS) * FPS);
  const first = await page.evaluate(() => window.elsewhen.f.year);
  const began = Date.now();
  for (let i = 0; i < n; i++) {
    await reach(page, first + shot.leap * shown(take, Math.floor(i / FPS / shot.every)));
    // The camera covers the same way in a second of a trial as in a second of the whole film.
    await look(page, shot, i / FPS / SECONDS);
    const frame = await photograph(page, 1000 / FPS);
    if (!film.stdin.write(frame)) await new Promise(r => film.stdin.once('drain', r));
    if (i % 60 === 0) {
      console.log(shot.name, take, i, 'of', n, `${((Date.now() - began) / (i + 1)).toFixed(0)} ms a frame`);
    }
  }
  film.stdin.end();
  await done;
  await browser.close();
}
/** Lays the two takes of a shot over each other. */
async function melt(shot) {
  const span = `floor(T/${shot.every})`;
  const part = `(T/${shot.every}-${span})`;
  const soft = `(${part}*${part}*(3-2*${part}))`;
  // How much of the second take is seen: more and more in every even span, less and less in every odd one.
  const second = `if(mod(${span},2),1-${soft},${soft})`;
  await run([
    ...['-i', `/tmp/${shot.name}-0.mkv`, '-i', `/tmp/${shot.name}-1.mkv`],
    ...['-filter_complex', `[0][1]blend=all_expr='A+(B-A)*(${second})'`],
    ...'-c:v libx264 -crf 12 -preset veryfast'.split(' '),
    `/tmp/${shot.name}.mkv`,
  ]);
}
/** The large film for screens, an older format for browsers that cannot read it, a narrow one for phones, and a still of each. */
async function cut(name) {
  const film = ['-i', `/tmp/${name}.mkv`];
  const old = '-c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart -an'.split(' ');
  const narrow = 'crop=ih*9/16:ih,scale=720:-2';
  const still = '-frames:v 1 -q:v 6'.split(' ');
  await run([
    ...film,
    ...'-c:v libsvtav1 -preset 6 -crf 50 -pix_fmt yuv420p10le -g 300 -an'.split(' '),
    `${out}/${name}.webm`,
  ]);
  await run([...film, '-vf', 'scale=1920:-2', ...old, '-crf', '30', `${out}/${name}.mp4`]);
  await run([...film, '-vf', narrow, ...old, '-crf', '29', `${out}/${name}-tall.mp4`]);
  await run([...film, '-vf', 'scale=1920:-2', ...still, `${out}/${name}.jpg`]);
  await run([...film, '-vf', narrow, ...still, `${out}/${name}-tall.jpg`]);
}

if (seconds === 'cut') {
  await cut(only);
  process.exit();
}
const launch = () =>
  chromium.launch({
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
if (only === 'peek') {
  const browser = await launch();
  const page = await open(browser, JSON.parse(seconds));
  writeFileSync(picture, await photograph(page, 0));
  await browser.close();
} else {
  for (const shot of SHOTS.filter(s => !only || s.name === only)) {
    await Promise.all([record(shot, 0), record(shot, 1)]);
    await melt(shot);
    if (!seconds) await cut(shot.name);
  }
}
