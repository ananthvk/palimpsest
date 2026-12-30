import { inOrder } from './gate';
import { buildMap, type StaticMap } from './sim/terrain';
import { rollout } from './game/prophecy';
import { WORLDS_RUN, shade, type Glimpse, type Ripple } from './game/ripple';
import type { ToOracle } from './protocol';
let m: StaticMap | null = null;
let port: MessagePort | null = null;
const queue: Extract<ToOracle, { t: 'cast' }>[] = [];
let busy = false;
let dim: { f: Extract<ToOracle, { t: 'shade' }>['f']; r: Ripple; got: Glimpse[] }[] = [];
/** Worlds where the player did nothing, run between readings. */
function shades() {
  const q = dim[0];
  if (busy || !q || !m) return;
  busy = true;
  const n = q.got.length;
  q.got.push(shade(q.f, m, q.r, n, n >= WORLDS_RUN));
  busy = false;
  if (q.got.length >= WORLDS_RUN * (q.r.x ? 2 : 1)) {
    if (dim[0] === q) dim.shift();
    port!.postMessage({
      t: 'shades',
      id: q.r.id,
      without: q.got.slice(0, WORLDS_RUN),
      with: q.got.slice(WORLDS_RUN),
    });
  }
  setTimeout(shades, 0);
}
function pump() {
  if (busy || !queue.length || !m) return;
  busy = true;
  const q = queue.shift()!;
  const sum = q.ps.map(() => 0);
  let k = 0;
  const go = () => {
    // A newer live reading replaces one that is still being taken.
    if (q.key === 'live' && queue.some(x => x.key === 'live' || x.key === 'deal')) {
      busy = false;
      pump();
      return;
    }
    const r = rollout(q.f, m!, q.ps, q.salt + k * 7919);
    r.forEach((v, i) => (sum[i] += v));
    k++;
    if (k < q.runs) setTimeout(go, 0);
    else {
      port!.postMessage({
        t: 'odds',
        key: q.key,
        odds: sum.map(s => (s + 0.35) / (q.runs + 0.7)),
        runs: q.runs,
      });
      busy = false;
      setTimeout(pump, 0);
    }
  };
  go();
}
self.onmessage = (e: MessageEvent<{ port: MessagePort }>) => {
  port = e.data.port;
  const orders = inOrder<ToOracle>(d => (d.t === 'cfg' ? d.cfg : undefined), obey);
  port.onmessage = (x: MessageEvent<ToOracle>) => orders(x.data);
};
function obey(d: ToOracle) {
  if (d.t === 'cfg') {
    m = buildMap(d.cfg);
    queue.length = 0;
    dim = [];
    pump();
  } else if (d.t === 'shade') {
    dim.push({ f: d.f, r: d.r, got: [] });
    if (dim.length === 1) setTimeout(shades, 0);
  } else {
    queue.push(d);
    pump();
  }
}
