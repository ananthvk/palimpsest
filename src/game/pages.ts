// Which pages of the encyclopedia have been written. In the Sandbox a god knows everything. In the games a page is
// blank until your people live where the thing lives, and what they have met stays met.
import { apart } from '../sim/around';
import { unbound } from '../protocol';
import type { Engine } from '../ui/engine';
import { natureOf, type Nature } from '../sim/nature';
import type { StaticMap } from '../sim/terrain';

export const nature = (m: StaticMap): Nature => m.nat ?? natureOf(m.cfg, m);
export class Pages {
  met = new Set<string>();
  all = true;
  private key = '';
  private at = -1;
  biomes = new Set<number>();
  open(e: Engine) {
    const c = e.save!.cfg;
    this.all = unbound(e.save!.mode);
    this.key = `elsewhen-pages-${e.save!.mode}-${c.seed}-${c.shape}-${c.nature ?? ''}`;
    this.met = new Set();
    this.at = -1;
    if (!this.all) {
      try {
        this.met = new Set(JSON.parse(localStorage.getItem(this.key) ?? '[]'));
      } catch {
        /* private window */
      }
    }
  }
  has(k: string) {
    return this.all || this.met.has(k);
  }
  /** Looks at who lives where, now and then. Returns the names of what is newly met. */
  look(e: Engine): string[] {
    const f = e.f!;
    const m = e.m!;
    if (this.all || f.year < this.at + 10 || f.pan?.phase === 'choose') return [];
    this.at = f.year;
    const n = nature(m);
    const pan = f.pan?.free ? null : f.pan;
    const L = f.live;
    const live = new Array(14).fill(0);
    const res = new Set<number>();
    const folk = new Set<number>();
    const kind = new Map(f.culs.map(c => [c.id, c.kind ?? 0]));
    let coast = 0;
    const mine: number[] = [];
    for (const i of m.landCells) {
      if (L.pop[i] < 45 || !(pan ? pan.of[L.rel[i]] === 1 : L.tech[i] >= 9)) continue;
      mine.push(i);
      live[m.biome[i]]++;
      if (m.coast[i]) coast++;
      if (L.res[i]) res.add(L.res[i]);
      folk.add(kind.get(L.cul[i]) ?? 0);
    }
    if (coast > 4) live[1] = coast;
    if (coast > 60) live[0] = coast;
    const out: string[] = [];
    const add = (k: string, name: string) => {
      if (!this.met.has(k)) {
        this.met.add(k);
        out.push(name);
      }
    };
    // The shy things take longer: a page needs more of a country the rarer the thing in it.
    live.forEach((c, b) => {
      if (c > 3) add(`l${b}`, '');
    });
    for (const x of n.beasts) {
      if (!x.monster && !x.died && x.folk === undefined && x.biomes.some(b => live[b] > 4 + (x.id % 5) * 7)) {
        add(`b${x.id}`, x.name);
      }
    }
    for (const p of n.plants) if (p.biomes.some(b => live[b] > 3 + (p.id % 4) * 6)) add(`p${p.id}`, p.name);
    for (const q of n.matter) if (res.has(q.role)) add(`m${q.role}`, q.name);
    for (const k of folk) add(`f${k}`, '');
    for (const q of f.lairs ?? []) {
      if (q.gone ? q.by : mine.some(i => apart(m, i, q.cell) < 90)) {
        add(`b${q.beast}`, n.beasts[q.beast].name);
      }
    }
    if (out.length) {
      try {
        localStorage.setItem(this.key, JSON.stringify([...this.met]));
      } catch {
        /* private window */
      }
    }
    return out.filter(Boolean);
  }
  count(n: Nature): [number, number] {
    const k = [
      ...n.beasts.filter(x => !x.died && x.folk === undefined).map(x => `b${x.id}`),
      ...n.plants.map(p => `p${p.id}`),
      ...n.matter.map(q => `m${q.role}`),
    ];
    return [k.filter(q => this.has(q)).length, k.length];
  }
}
