// Answers questions about possible futures: the odds of a prophecy, what a deed changed, what the stars say.
// The futures themselves are run by helpers, as many as the machine has cores to spare.
import { Crew, handsFor, type Hand } from './futures/crew';
import { shadesOf } from './futures/runs';
import { WORLDS_RUN, type Glimpse } from './game/ripple';
import type { FromHelper, ToHelper } from './futures/helper.worker';
import type { MapConfig } from './sim/terrain';
import type { FromOracle, ToOracle } from './protocol';

let port: MessagePort | null = null;
let cfg: MapConfig | null = null;
const helpers: Worker[] = [];
const machine = navigator as Navigator & { deviceMemory?: number };
const crew = new Crew(hire, handsFor(machine.hardwareConcurrency || 2, machine.deviceMemory ?? 0));

function hire(n: number): Hand {
  const o = new Worker(new URL('./futures/helper.worker.ts', import.meta.url), { type: 'module' });
  const tell = (d: ToHelper) => o.postMessage(d);
  o.onmessage = (e: MessageEvent<FromHelper>) => crew.heard(n, e.data.id, e.data.k, e.data.seen);
  helpers.push(o);
  tell({ t: 'cfg', cfg: cfg! });
  return {
    job: (id, job) => tell({ t: 'job', id, job }),
    run: (id, k) => tell({ t: 'run', id, k }),
    drop: id => tell({ t: 'drop', id }),
  };
}
const answer = (d: FromOracle) => port!.postMessage(d);

self.onmessage = (e: MessageEvent<{ port: MessagePort }>) => {
  port = e.data.port;
  port.onmessage = (x: MessageEvent<ToOracle>) => obey(x.data);
};
function obey(d: ToOracle) {
  if (d.t === 'cfg') {
    cfg = d.cfg;
    crew.forget(() => true);
    for (const h of helpers) h.postMessage({ t: 'cfg', cfg } satisfies ToHelper);
  } else if (d.t === 'shade') {
    crew.add('shade', { kind: 'shade', f: d.f, r: d.r }, shadesOf(d.r), false, seen => {
      const got = seen as Glimpse[];
      answer({ t: 'shades', id: d.r.id, without: got.slice(0, WORLDS_RUN), with: got.slice(WORLDS_RUN) });
    });
  } else {
    // A newer reading of the same prophecies replaces one that is still being taken.
    crew.forget(key => key === 'live' || (d.key === 'before' && key === 'before'));
    crew.add(d.key, { kind: 'cast', f: d.f, ps: d.ps, salt: d.salt }, d.runs, true, seen => {
      const sum = d.ps.map((_, i) => (seen as number[][]).reduce((n, r) => n + r[i], 0));
      answer({ t: 'odds', key: d.key, odds: sum.map(s => (s + 0.35) / (d.runs + 0.7)), runs: d.runs });
    });
  }
}
