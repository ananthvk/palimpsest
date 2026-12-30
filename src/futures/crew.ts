// Shares out possible futures among helpers, one run at a time, and puts the answers back in order.
import type { Job, Seen } from './runs';

/** One pair of hands: it is given a job once, then asked for runs of it by number. */
export interface Hand {
  job(id: number, job: Job): void;
  run(id: number, k: number): void;
  drop(id: number): void;
}
interface Order {
  id: number;
  key: string;
  job: Job;
  runs: number;
  given: number;
  seen: Seen[];
  back: number;
  done: (seen: Seen[]) => void;
}
interface Seat {
  hand: Hand;
  busy: boolean;
  knows: Set<number>;
}

export class Crew {
  private seats: Seat[] = [];
  private orders: Order[] = [];
  private last = 0;
  constructor(
    private hire: (n: number) => Hand,
    private most: number,
  ) {}

  /** Takes on a job. `first` puts it ahead of the ones that are only waiting. */
  add(key: string, job: Job, runs: number, first: boolean, done: (seen: Seen[]) => void) {
    const order: Order = { id: ++this.last, key, job, runs, given: 0, seen: [], back: 0, done };
    const at = first ? this.orders.findIndex(o => o.job.kind !== 'cast') : -1;
    if (at < 0) this.orders.push(order);
    else this.orders.splice(at, 0, order);
    this.share();
  }
  /** Forgets every job that `gone` picks. Runs still under way are thrown away when they come in. */
  forget(gone: (key: string) => boolean) {
    for (const o of this.orders.filter(x => gone(x.key))) this.finish(o);
  }
  /** A helper is back with a run. */
  heard(n: number, id: number, k: number, seen: Seen) {
    this.seats[n].busy = false;
    const o = this.orders.find(x => x.id === id);
    if (o) {
      o.seen[k] = seen;
      o.back++;
      if (o.back === o.runs) {
        this.finish(o);
        o.done(o.seen);
      }
    }
    this.share();
  }
  private finish(o: Order) {
    this.orders.splice(this.orders.indexOf(o), 1);
    for (const s of this.seats) if (s.knows.delete(o.id)) s.hand.drop(o.id);
  }
  private free(): Seat | undefined {
    const idle = this.seats.find(s => !s.busy);
    if (idle || this.seats.length >= this.most) return idle;
    // A new helper has to build the whole map first, so none is hired before there is work for it.
    const seat: Seat = { hand: this.hire(this.seats.length), busy: false, knows: new Set() };
    this.seats.push(seat);
    return seat;
  }
  private share() {
    for (;;) {
      const o = this.orders.find(x => x.given < x.runs);
      const s = o && this.free();
      if (!o || !s) return;
      if (!s.knows.has(o.id)) {
        s.knows.add(o.id);
        s.hand.job(o.id, o.job);
      }
      s.busy = true;
      s.hand.run(o.id, o.given++);
    }
  }
}

/** How many helpers suit this machine: the page and the world itself keep a core each. */
export function handsFor(cores: number, memory: number): number {
  const most = memory && memory <= 4 ? 2 : 6;
  return Math.max(1, Math.min(most, cores - 2));
}
