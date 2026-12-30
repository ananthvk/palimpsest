// The Pantheon sandbox without a screen: random orders to the gods, then the same history again from a saved moment.
// Usage: npx tsx scripts/heaven.ts <firstSeed> <count> <years> [fuzz|watch|read] [gods=4] [hard=1.1]
// fuzz gives random orders and miracles, watch leaves the gods alone, read also prints what the chronicle says of them.
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { PAN_FIRST, choosePeople, openPantheon, perform } from '../src/sim/pantheon';
import { HEAVEN, feeling } from '../src/sim/heaven';
import { ORDER } from '../src/sim/decrees';
import { POWERS, type Act } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { index } from '../src/sim/core';
import type { World } from '../src/sim/types';

const [s0, n, years] = process.argv.slice(2, 5).map(Number);
const how = process.argv[5] ?? 'fuzz';
const gods = +(process.argv[6] ?? 4);
const hard = +(process.argv[7] ?? 1.1);

/** Chance for the test itself, apart from the world's own. */
let seed = 1;
const roll = (k: number) => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return Math.floor((seed / 2 ** 32) * k);
};
const print = (w: World) => {
  let h = 0;
  const eat = (s: string) => {
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  };
  eat(w.own.join() + w.rel.join() + w.pop.join() + w.rng + JSON.stringify(w.pan));
  return (h >>> 0).toString(16);
};
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1');

function randomAct(w: World): Act {
  const pan = w.pan!;
  const y = w.year;
  const god = () => 1 + roll(pan.gods.length);
  const realm = () => w.alive[roll(w.alive.length)] ?? 0;
  if (roll(2)) {
    const p = POWERS[roll(POWERS.length)];
    const a = realm();
    const cell = p.target === 'cell' || !a ? w.m.landCells[roll(w.m.landCells.length)] : w.pol[a].cap;
    return { y, k: p.key, c: cell, a: p.target === 'cell' ? undefined : a, b: realm() };
  }
  const c = roll(12);
  const x: Act = { y, k: 'heaven', c };
  if (c === ORDER.raise) return { ...x, a: roll(w.religions.length), b: roll(5) };
  if (c === ORDER.war || c === ORDER.peace) return { ...x, a: god(), b: god() };
  if (c === ORDER.forbid) return { ...x, a: roll(POWERS.length + 2), b: roll(2) };
  if (c === ORDER.spare) return { ...x, a: realm(), b: roll(2) };
  if (c === ORDER.number) return { ...x, a: roll(HEAVEN.most + 2) };
  if (c === ORDER.strength) return { ...x, a: 8 + roll(10), b: roll(2) };
  if (c === ORDER.become) return { ...x, a: roll(pan.gods.length + 1) };
  return { ...x, a: god(), b: 1 + roll(12) };
}
/** What must hold every year, whatever the player did. */
function check(w: World, bad: Map<string, number>) {
  const pan = w.pan!;
  const wrong = (k: string) => bad.set(k, (bad.get(k) ?? 0) + 1);
  const live = pan.gods.filter(g => !g.fell);
  if (live.length > HEAVEN.most) wrong('too many gods');
  if (pan.phase !== 'live') wrong(`phase ${pan.phase}`);
  if (pan.you && pan.gods[pan.you - 1].fell) wrong('player is a fallen god');
  if (new Set(live.map(g => g.color)).size < live.length) wrong('two gods in one colour');
  for (const g of pan.gods) {
    if (!(g.power >= 0 && g.power <= HEAVEN.full + 0.01)) wrong('power');
    if (!Number.isFinite(g.share)) wrong('share');
    if (g.fell && pan.of.includes(g.id)) wrong('fallen god still owns a faith');
  }
  for (const b of pan.sky!.bonds) {
    if (pan.gods[b.a - 1].fell || pan.gods[b.b - 1].fell) wrong('bond with the dead');
    if (!Number.isFinite(feeling(b))) wrong('feeling');
  }
}
const TELL = /heaven|cast|speaks, and the|at war,|sky|jealous|counting|promise|pact|cold/i;

for (let s = s0; s < s0 + n; s++) {
  seed = s * 7919 + 1;
  const cfg = { seed: s, w: 136, h: 86, shape: 'continents' as const, land: 0.38 };
  const w = createWorld(cfg);
  const bad = new Map<string, number>();
  const acts: Act[] = [];
  const told: Record<string, number> = {};
  const mark = (k: string) => (told[k] = (told[k] ?? 0) + 1);
  const shares: string[] = [];
  let kept: ReturnType<typeof freeze> | null = null;
  const half = PAN_FIRST + ((years - PAN_FIRST) >> 1);
  const drain = () => {
    for (const e of w.out) {
      if (/undefined|NaN|null|\[object/.test(e.s)) bad.set(e.s.slice(0, 90), 1);
      if (e.k !== 'god') continue;
      mark(`level${e.i}`);
      if (/War in heaven|are at war, because|sky splits/.test(e.s)) mark('wars');
      if (/promise to leave/.test(e.s)) mark('pacts');
      if (/jealous|has been counting/.test(e.s)) mark('jealous');
      if (/goes cold/.test(e.s)) mark('faded');
      if (/speaks, and the/.test(e.s)) mark('born');
      if (how === 'read' && (e.i >= 2 || TELL.test(e.s))) console.log(e.y, e.i, plain(e.s));
    }
    w.out.length = 0;
  };
  while (w.year < PAN_FIRST) {
    step(w);
    w.out.length = 0;
  }
  openPantheon(w, hard, s % 2 === 0, true);
  index(w);
  const player = how === 'fuzz' && s % 3 === 0;
  choosePeople(w, player ? w.pan!.cands[0] : 0, player ? 'Ob' : '');
  const doAct = (x: Act) => {
    index(w);
    if (!perform(w, x)) acts.push(x);
  };
  if (gods !== 4) doAct({ y: w.year, k: 'heaven', c: ORDER.number, a: gods });
  while (w.year < years) {
    step(w);
    if (how === 'fuzz' && roll(6) === 0) doAct(randomAct(w));
    drain();
    check(w, bad);
    if (w.year === half) kept = freeze(w);
    if (w.year % 200 === 0) {
      shares.push(w.pan!.gods.map(g => (g.fell ? '.' : Math.round(g.share * 100))).join('/'));
    }
  }
  const again = thaw(kept!, w.m);
  while (again.year < years) {
    step(again);
    again.out.length = 0;
    for (const x of acts) {
      if (x.y !== again.year) continue;
      index(again);
      perform(again, x);
      again.out.length = 0;
    }
  }
  if (print(again) !== print(w)) bad.set('REPLAY DIFFERS', 1);
  console.log(
    s,
    bad.size ? JSON.stringify([...bad]) : 'clean',
    JSON.stringify(told),
    shares.join(' '),
    print(w),
  );
}
