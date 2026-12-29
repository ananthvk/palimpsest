import { buildMap, type StaticMap } from './sim/terrain';
import { rollout } from './game/prophecy';
import type { ToOracle } from './protocol';
let m: StaticMap | null = null, port: MessagePort | null = null; const queue: Extract<ToOracle, { t: 'cast' }>[] = []; let busy = false;
function pump() {
  if (busy || !queue.length || !m) return; busy = true; const q = queue.shift()!; const sum = q.ps.map(() => 0); let k = 0;
  const go = () => {
    // A newer live reading replaces one that is still being taken.
    if (q.key === 'live' && queue.some(x => x.key === 'live' || x.key === 'deal')) { busy = false; pump(); return; }
    const r = rollout(q.f, m!, q.ps, q.salt + k * 7919); r.forEach((v, i) => (sum[i] += v)); k++;
    if (k < q.runs) setTimeout(go, 0); else { port!.postMessage({ t: 'odds', key: q.key, odds: sum.map(s => (s + 0.35) / (q.runs + 0.7)), runs: q.runs }); busy = false; setTimeout(pump, 0); }
  }; go();
}
self.onmessage = (e: MessageEvent<{ port: MessagePort }>) => { port = e.data.port; port.onmessage = (x: MessageEvent<ToOracle>) => { const d = x.data; if (d.t === 'cfg') { m = buildMap(d.cfg); queue.length = 0; pump(); } else { queue.push(d); pump(); } }; };
