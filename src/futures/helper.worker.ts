// A helper on a processor core of its own. It keeps the map, and runs the futures it is asked for.
import { inOrder } from '../gate';
import { buildMap, type MapConfig, type StaticMap } from '../sim/terrain';
import { runOne, type Job, type Seen } from './runs';

export type ToHelper =
  | { t: 'cfg'; cfg: MapConfig }
  | { t: 'job'; id: number; job: Job }
  | { t: 'run'; id: number; k: number }
  | { t: 'drop'; id: number };
export interface FromHelper {
  id: number;
  k: number;
  seen: Seen;
}
let m: StaticMap | null = null;
const jobs = new Map<number, Job>();
const orders = inOrder<ToHelper>(d => (d.t === 'cfg' ? d.cfg : undefined), obey);
self.onmessage = (e: MessageEvent<ToHelper>) => orders(e.data);
function obey(d: ToHelper) {
  if (d.t === 'cfg') m = buildMap(d.cfg);
  else if (d.t === 'job') jobs.set(d.id, d.job);
  else if (d.t === 'drop') jobs.delete(d.id);
  else {
    const job = jobs.get(d.id);
    self.postMessage({ id: d.id, k: d.k, seen: job && m ? runOne(job, d.k, m) : [] } satisfies FromHelper);
  }
}
