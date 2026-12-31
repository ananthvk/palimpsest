// Watching: the game picks what to show, flies there, lets time crawl while one reads, and runs on to the next thing.
import type { Ev } from '../sim/types';
import { nextScene, readingTime, remember, type Cast } from '../game/scenes';
import { E } from './engine';
import { plain } from './timeline/marks';

/** Years a second between two scenes and during one, and how long an empty screen may last, in milliseconds. */
const RUN = 14;
const CRAWL = 0.4;
const EMPTY = 2600;
const BEAT = 200;
/** How many provinces fit across the screen in a scene. */
const ACROSS = { wide: 46, narrow: 20 };

interface Show {
  ready: Ev[];
  cast: Cast;
  seen: number;
  last: Ev | null;
  /** When this scene ends, or when the last one did. */ till: number;
  timer: number;
  /** The speed the player had chosen before. */ wish: number;
}
let show: Show | null = null;
/** The scene on the screen, if there is one. */
export const scene = { now: null as Ev | null };
export const watching = () => !!show;

export function startWatching() {
  if (show || !E.f) return;
  E.select(null);
  E.setMode('live');
  show = { ready: [], cast: new Map(), seen: E.evs.length, last: null, till: performance.now(), timer: 0, wish: E.wish };
  show.timer = window.setInterval(beat, BEAT);
  E.run(RUN);
}
export function stopWatching() {
  if (!show) return;
  clearInterval(show.timer);
  const { wish } = show;
  show = null;
  scene.now = null;
  E.run(0);
  E.wish = wish;
  E.bump();
}
/** Leaves with a page open that says more about what was on the screen. */
export function lookCloser(open: (e: Ev) => void) {
  const e = scene.now;
  stopWatching();
  if (e) open(e);
}
function beat() {
  const s = show;
  if (!s) return;
  if (E.screen !== 'play' || E.sel || E.view !== null) return stopWatching();
  // A new world, or one that was wound back, has another chronicle.
  if (E.evs.length < s.seen) s.seen = E.evs.length;
  for (; s.seen < E.evs.length; s.seen++) {
    const e = E.evs[s.seen];
    if (e.i >= 2 && e.c >= 0) s.ready.push(e);
  }
  // Paused by hand. Nothing moves until it goes on.
  if (!E.speed) {
    s.till += BEAT;
    return;
  }
  const t = performance.now();
  if (scene.now) {
    if (t < s.till) {
      // A ring goes out from the place now and then, so that the eye finds it.
      if (!E.pings.length) E.pings.push({ c: scene.now.c, t, big: true });
      return;
    }
    scene.now = null;
    s.till = t;
    E.run(RUN);
    return;
  }
  const year = E.f!.year;
  const e = nextScene(s.ready, s.cast, s.last, year, t - s.till < EMPTY);
  if (!e) return;
  s.ready = s.ready.filter(q => q !== e && year - q.y < 14);
  s.last = e;
  remember(s.cast, e);
  scene.now = e;
  s.till = t + readingTime(plain(e.s));
  E.go(e.c, innerWidth / (innerWidth > 860 ? ACROSS.wide : ACROSS.narrow));
  if (E.fly) E.fly.out = true;
  E.run(CRAWL);
}
