// How often does each power really change something? npx tsx scripts/ripple.ts <seed> <power> ...   "calm" where nobody is angry is a fair zero.
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act, PW, type Act, type PowerKey } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { P, index } from '../src/sim/core';
import { nearCity } from '../src/sim/land';
import { AFTER, WHAT, WORLDS_RUN, glimpse, shade, verdict, type Ripple } from '../src/game/ripple';
const seed = +process.argv[2];
const cfg = { seed, w: 136, h: 86, shape: 'continents' as const, land: 0.38 };
const m = buildMap(cfg);
const w0 = createWorld(cfg, m);
while (w0.year < 500) {
  step(w0);
  w0.out.length = 0;
}
index(w0);
const f = freeze(w0);
const ts = [...w0.alive].sort((a, b) => w0.pol[b].cells - w0.pol[a].cells);
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
for (const k of process.argv.slice(3) as PowerKey[]) {
  for (const pick of [0, 2, 5]) {
    const t = ts[pick];
    const p = w0.pol[t];
    const b =
      PW[k].target === 'pair'
        ? [...p.relto].filter(([q]) => !w0.pol[q].died).sort((x, y) => y[1].border - x[1].border)[0]?.[0]
        : undefined;
    const x: Act = { y: 500, k, c: p.cap, a: PW[k].target === 'cell' ? undefined : t, b };
    const place = nearCity(w0, p.cap);
    const r: Ripple = {
      id: 1,
      y: 500,
      k,
      c: p.cap,
      pol: t,
      what: WHAT[k]!.replace('@', place).replace('%', P(p)),
      place,
      pols: w0.pol.length,
      rels: w0.religions.length,
      x,
    };
    r.without = Array.from({ length: WORLDS_RUN }, (_, i) => shade(f, m, r, i));
    r.with = Array.from({ length: WORLDS_RUN }, (_, i) => shade(f, m, r, i + 8, true));
    let hit = 0;
    let line = '';
    for (let i = 0; i < 4; i++) {
      const w = thaw(f, m);
      w.rng = (w.rng + i * 977 + 5) | 0;
      act(w, x);
      while (w.year < 500 + AFTER) {
        step(w);
        w.out.length = 0;
      }
      r.now = glimpse(w, r.c, r.pol);
      const v = verdict(w, r);
      if (v.big) {
        hit++;
        line ||= plain(v.s);
      }
    }
    console.log(k.padEnd(8), pick, `${hit}/4`, line);
  }
}
