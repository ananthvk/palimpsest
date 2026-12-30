// Plays the Oracle game with bots, to see whether skill matters. Usage: tsx scripts/playtest.ts <bot> <seeds> [runs]
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act, POWERS, PW, type PowerKey } from '../src/sim/powers';
import { freezeLight } from '../src/sim/snapshot';
import { rnd, pick } from '../src/sim/rng';
import { index, cellsOf } from '../src/sim/core';
import {
  FIRST,
  advance,
  candidates,
  deal,
  handSize,
  newGame,
  nextChapter,
  priceOf,
  rollout,
  speak,
  type Game,
  type Prophecy,
} from '../src/game/prophecy';
import type { World } from '../src/sim/types';
const [bot, seeds, runsA] = process.argv.slice(2);
const RUNS = +(runsA ?? 8);
const g0 = { rng: 99 };
function plan(w: World, p: Prophecy): [PowerKey, number, number?, number?][] {
  const a = w.pol[p.a];
  const b = w.pol[p.b];
  const cap = a?.cap ?? 0;
  const near =
    a && !a.died
      ? [...a.relto]
          .filter(([q, r]) => !w.pol[q].died && r.border > 0)
          .map(([q]) => w.pol[q])
          .sort((x, y) => y.mil - x.mil)
      : [];
  switch (p.kind) {
    case 'fall':
      return near[0]
        ? [
            ['hatred', cap, near[0].id, a.id],
            ['madden', cap, a.id],
            ['schism', cap, a.id],
          ]
        : [['schism', cap, a.id]];
    case 'stand':
      return [['heir', cap, a.id], a.wars ? ['peace', cap, a.id] : ['calm', cap], ['anoint', cap, a.id]];
    case 'grow':
    case 'outgrow': {
      const e = index(w);
      const cs = cellsOf(a.id);
      void e;
      const edge =
        [...cs].find(i => {
          for (let d = 0; d < 8; d++) {
            const j = w.m.nb[i * 8 + d];
            if (j >= 0 && w.m.land[j] && w.own[j] !== a.id) return true;
          }
          return false;
        }) ?? cap;
      return [
        ['anoint', cap, a.id],
        ['grant', edge, a.id],
        near.length ? ['hatred', cap, a.id, near[near.length - 1].id] : ['gold', cap, a.id],
      ];
    }
    case 'shrink':
      return [
        ['schism', cap, a.id],
        ...(near[0] ? [['hatred', cap, near[0].id, a.id] as [PowerKey, number, number, number]] : []),
      ];
    case 'capture': {
      const o = w.own[w.cities[p.a].cell];
      return o && o !== b.id
        ? [
            ['anoint', b.cap, b.id],
            ['hatred', b.cap, b.id, o],
          ]
        : [];
    }
    case 'lose':
      return [['revolt', w.cities[p.b].cell]];
    case 'crown': {
      let h = -1;
      for (const i of w.m.landCells) if (w.cul[i] === p.a && (h < 0 || w.pop[i] > w.pop[h])) h = i;
      return h >= 0 ? [['crown', h]] : [];
    }
    case 'kneel':
      return b && !b.died
        ? [
            ['hatred', b.cap, b.id, a.id],
            ['anoint', b.cap, b.id],
            ['madden', cap, a.id],
          ]
        : [];
    case 'learn':
      return [
        ['inspire', cap],
        ['inspire', cap],
        ['inspire', cap],
      ];
    case 'split':
      return [
        ['schism', cap, a.id],
        ['discord', cap],
      ];
    case 'faith':
      return [];
  }
}
const ease: Partial<Record<Prophecy['kind'], number>> = {
  crown: 0.95,
  lose: 0.75,
  split: 0.85,
  shrink: 0.6,
  grow: 0.5,
  outgrow: 0.45,
  fall: 0.45,
  kneel: 0.4,
  capture: 0.4,
  learn: 0.5,
  stand: 0.6,
};
for (const s of seeds.split(',').map(Number)) {
  const cfg = {
    seed: s,
    w: 136,
    h: 86,
    shape: 'continents' as const,
    land: 0.38,
    ...(process.env.NATURE ? { nature: process.env.NATURE as 'magic' } : {}),
  };
  const m = buildMap(cfg);
  const w = createWorld(cfg, m);
  while (w.year < FIRST) {
    step(w);
    w.out.length = 0;
  }
  const g: Game = newGame(s, w.year);
  const log: string[] = [];
  while (g.phase !== 'over' && g.phase !== 'won') {
    const c = candidates(w, g, g.end, 26);
    const f = freezeLight(w);
    const sum = c.map(() => 0);
    for (let r = 0; r < RUNS; r++) rollout(f, m, c, w.year * 3 + r * 7919).forEach((x, i) => (sum[i] += x));
    c.forEach((p, i) => (p.odds = (sum[i] + 0.35) / (RUNS + 0.7)));
    g.hand = deal(g, c, handSize(g));
    const val = (p: Prophecy) =>
      p.pay * (bot === 'smart' ? Math.max(p.odds, ease[p.kind] ?? 0.2) : bot === 'greedy' ? 1 : p.odds);
    const best = [...g.hand].sort((a, b) => val(b) - val(a)).slice(0, g.slots);
    speak(
      g,
      (bot === 'random' ? g.hand.slice(0, g.slots) : best).map(p => p.id),
      w,
    );
    const said = g.said;
    const tried = new Map<number, number>();
    let used = 0;
    while (g.phase === 'live') {
      if (bot === 'smart' && (w.year - g.start) % 6 === 0) {
        for (const p of [...said].sort((a, b) => b.pay - a.pay)) {
          if (p.state !== 'open') continue;
          const pl = plan(w, p);
          const k = tried.get(p.id) ?? 0;
          if (!pl.length || k > 5) continue;
          const x = pl[k % pl.length];
          const cost = priceOf(g, PW[x[0]]);
          if (g.inf < cost) continue;
          tried.set(p.id, k + 1);
          if (!act(w, { y: w.year, k: x[0], c: x[1], a: x[2], b: x[3] })) {
            g.inf -= cost;
            used++;
          }
        }
      }
      if (bot === 'random' && rnd(g0) < 0.1) {
        const p = pick(g0, POWERS);
        if (g.inf >= priceOf(g, p)) {
          const cell = pick(g0, [...m.landCells]);
          if (!act(w, { y: w.year, k: p.key, c: cell, a: w.own[cell] || undefined, b: pick(g0, w.alive) })) {
            g.inf -= priceOf(g, p);
          }
          g.used = (g.used ?? 0) + 1;
        }
      }
      step(w);
      w.out.length = 0;
      advance(g, w);
    }
    log.push(
      `${g.got}/${g.need}(${said.filter(p => p.state === 'kept').length}k ${used}p ${said.map(p => p.kind[0] + p.kind[1] + (p.state === 'kept' ? '+' : '-')).join('')})`,
    );
    if ((g.phase as string) === 'boon') nextChapter(g, w, g.offer.includes('tongue') ? 'tongue' : g.offer[0]);
  }
  console.log(`${bot} ${s}: ${g.phase} ch${g.chapter} renown ${g.renown} | ${log.join(' ')}`);
}
