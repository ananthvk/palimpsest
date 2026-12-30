// Spirits. A river that was talked to for long enough either goes on to be a god or stays what it is, awake. So do dead
// queens, old woods and what is left of gods. Good ones help travellers, bad ones do not, and either can be asked: people
// sign contracts with them. What becomes of a contract follows from whether its price is paid.
import { apart } from '../around';
import { P, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { godName } from '../language';
import { note } from '../nobles';
import { chance, hash, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { soulful } from '../souls';
import type { Cult } from '../divine/cult';
import type { Polity, World } from '../types';
import { GIFTS, PRICES, SPIRITS, called, type GiftKey, type SpiritKey } from './kinds';

export interface Spirit {
  id: number;
  kind: SpiritKey;
  name: string;
  cell: number;
  y: number;
  /** From -1, which is dangerous, to 1, which is kind. */ heart: number;
  /** 0 to 1. */ might: number;
  /** The cult it was, if it was one. */ was?: number;
  pact?: {
    pol: number;
    by: string;
    y: number;
    gift: GiftKey;
    price: number;
    cul: number;
    rel: number;
    was: number;
  };
  /** How many contracts it has had, and how many were kept to the end. */ signed: number;
  gone?: number;
  how?: string;
  log: [number, string][];
}
/** A spirit as a link inside a text. */
export const Z = (s: Spirit) => `[[z${s.id}|${s.name}]]`;
export const spirits = (w: World) => (w.spirits?.all ?? []).filter(s => !s.gone);
const MOST = 40;
function wake(
  w: World,
  kind: SpiritKey,
  name: string,
  cell: number,
  line: string,
  might: number,
  was?: number,
) {
  const box = (w.spirits ??= { id: 0, all: [], seen: [] });
  const s: Spirit = {
    id: ++box.id,
    kind,
    name,
    cell,
    y: w.year,
    heart: clamp(SPIRITS[kind].heart + ((hash(w.cfg.seed, box.id, 5) % 100) / 100 - 0.5) * 0.9, -1, 1),
    might,
    was,
    signed: 0,
    log: [[w.year, line]],
  };
  box.all.push(s);
  if (box.all.length > 110) box.all = box.all.filter(q => !q.gone || w.year - q.gone < 300).slice(-110);
  ev(w, 'faith', might > 0.5 ? 1 : 0, line.replace(name, Z(s)), cell);
}
/** A cult that was loved and then forgotten does not have to vanish. The thing itself has learned to listen. */
function fromCults(w: World) {
  const box = (w.spirits ??= { id: 0, all: [], seen: [] });
  for (const c of w.divine?.cults ?? []) {
    if (!c.gone || c.gone < w.year - 6 || box.seen.includes(c.id)) continue;
    box.seen.push(c.id);
    if (box.seen.length > 80) box.seen.shift();
    if ((c.peak ?? 0) < 20 || !chance(w, 0.35 + (c.peak ?? 0) / 120)) continue;
    const kind = (Object.keys(SPIRITS) as SpiritKey[]).find(k => SPIRITS[k].from.includes(c.was)) ?? 'echo';
    wake(w, kind, c.name, c.cell, woke(w, c, kind), clamp((c.peak ?? 20) / 80, 0.2, 1), c.id);
  }
}
const woke = (w: World, c: Cult, kind: SpiritKey) =>
  fresh(w, [
    `Nobody prays to ${c.name} near ${nearCity(w, c.cell)} any more. ${c.name} finds that it can do without, and stays. It is ${called(kind)} now, and rather relieved`,
    `The shrine of ${c.name} near ${nearCity(w, c.cell)} is empty, and somebody in it says “finally”. It never became a god. It did wake up`,
  ]);
/** Where the ground hums, or nobody has been for long enough, things wake by themselves. */
function wild(w: World) {
  if (spirits(w).length >= MOST || !chance(w, 0.1 * num(w, 'spirits.wake'))) return;
  const i = w.m.landCells[rint(w, w.m.landCells.length)];
  if (w.pop[i] < 0.4 || spirits(w).some(s => apart(w.m, s.cell, i) < 60)) return;
  const hum = 0.25 + (w.m.mana?.[i] ?? 0.2);
  const kind = wpick(w, Object.keys(SPIRITS) as SpiritKey[], k => SPIRITS[k].wild?.(w, i) ?? 0);
  if (!kind || !chance(w, clamp(hum * SPIRITS[kind].wild!(w, i)))) return;
  const name = godName(w, w.langs, w.cultures[w.cul[i]].lang);
  wake(
    w,
    kind,
    name,
    i,
    `Something near ${nearCity(w, i)} says its name when it is asked. It is ${name}, ${called(kind)}. ${pick(w, SPIRITS[kind].seen)}`,
    0.2 + 0.5 * hum,
  );
}
/** What it does to whoever lives near, asked or not. */
function mood(w: World, s: Spirit) {
  const i = s.cell;
  const by = s.heart * s.might;
  w.boon[i] *= 1 + 0.03 * by;
  w.unrest[i] = clamp(w.unrest[i] - 0.01 * by);
  // Its home is what it is. Build over it and it changes.
  if (s.kind !== 'house' && s.kind !== 'elder') {
    s.heart = clamp(s.heart - 0.004 * clamp(w.dev[i] - 0.45), -1, 1);
  }
  if (!chance(w, 0.02)) return;
  const at = nearCity(w, i);
  const does = s.heart > 0.15 ? SPIRITS[s.kind].good : s.heart < -0.15 ? SPIRITS[s.kind].bad : [];
  if (!does.length) return;
  const line = fresh(
    w,
    does.map(l => l.replaceAll('AT', at).replaceAll('IT', Z(s))),
  );
  // The same thing twice from the same spirit is a habit, and nobody tells it twice.
  if (s.log.some(l => l[1] === line)) return;
  if (s.heart < 0) w.pop[i] *= 0.998;
  note(s.log, [w.year, line], 16);
  ev(w, 'faith', 0, line, i);
}
/** Somebody who needs something goes to somebody who has it. */
function sign(w: World, s: Spirit) {
  const o = w.own[s.cell];
  if (s.pact || !o || s.heart < -0.5) return;
  const p = w.pol[o];
  if (p.ruler.beast !== undefined || p.ruler.mind) return;
  const need = (p.wars ? 0.03 : 0.006) + 0.02 * clamp(1 - w.boon[s.cell]) + 0.01 * p.ruler.amb;
  if (!chance(w, need * num(w, 'spirits.sign'))) return;
  const k = SPIRITS[s.kind];
  const gift = wpick(w, k.gives, g =>
    g === 'arms' ? (p.wars ? 3 : 0.4) : g === 'rain' ? 2.5 - 1.5 * w.boon[s.cell] : 1,
  )!;
  const price = wpick(
    w,
    PRICES.map((_, n) => n).filter(n => PRICES[n].fits.includes(s.kind)),
    () => 1,
  )!;
  s.pact = { pol: o, by: p.ruler.name, y: w.year, gift, price, cul: p.cul, rel: p.rel, was: w.dev[s.cell] };
  s.signed++;
  const line = `${p.ruler.name} of ${P(p)} goes alone to see ${Z(s)}, ${called(s.kind)}, and comes back with a contract: ${GIFTS[gift].says}. The price is ${PRICES[price].says}`;
  note(s.log, [w.year, line], 16);
  ev(w, 'faith', p.cells > 60 ? 2 : 1, line, s.cell);
}
function keep(w: World, s: Spirit) {
  const x = s.pact!;
  const p = w.pol[x.pol];
  if (p.died || w.own[s.cell] !== x.pol) {
    s.pact = undefined;
    note(
      s.log,
      [
        w.year,
        p.died
          ? 'The realm that signed is gone. The contract is kept anyway, in a drawer nobody has'
          : 'Its home belongs to somebody else now, and the contract is over',
      ],
      16,
    );
    return;
  }
  const why = PRICES[x.price].broken(w, p, s);
  if (why && chance(w, 0.35)) {
    s.heart = clamp(s.heart - 0.7, -1, 1);
    s.pact = undefined;
    // It takes back what it gave, with interest.
    w.boon[s.cell] *= 0.5;
    p.legit = clamp(p.legit - 0.08, 0.02, 1);
    const line = fresh(w, [
      `${why}. ${Z(s)} reads the contract aloud, from the hill, to everybody in ${P(p)}, and then tears it up. Nobody sleeps`,
      `${why}. That was the price, and ${Z(s)} had been counting. By evening every well near ${nearCity(w, s.cell)} tastes of iron`,
    ]);
    note(s.log, [w.year, line], 16);
    ev(w, 'faith', p.cells > 60 ? 2 : 1, line, s.cell);
    return;
  }
  GIFTS[x.gift].does?.(w, p, s, s.might);
  s.might = clamp(s.might + 0.002, 0, 1);
}
/** What spirits add to the army of a realm that has their word. */
export const sworn = (w: World, p: Polity): number => {
  let n = 0;
  for (const s of w.spirits?.all ?? []) {
    if (!s.gone && s.pact?.pol === p.id && s.pact.gift === 'arms') n += 0.22 * s.might;
  }
  return Math.min(0.5, n);
};
export function wakeful(w: World) {
  if (!soulful(w)) return;
  if (w.year % 3 === 0) fromCults(w);
  const shard = w.divine?.shards?.shift();
  if (shard) {
    const name = godName(w, w.langs, w.cultures[w.cul[shard.cell] || 1].lang);
    wake(
      w,
      'echo',
      name,
      shard.cell,
      `Something is awake near ${nearCity(w, shard.cell)} since ${shard.of} came apart. It belongs to neither half. It says that its name is ${name}, after a pause`,
      shard.might,
    );
  }
  wild(w);
  for (const s of spirits(w)) {
    if (!w.m.land[s.cell] && s.kind !== 'water') {
      s.gone = w.year;
      s.how = 'Its home is under the sea';
      note(s.log, [w.year, s.how], 16);
      continue;
    }
    mood(w, s);
    if (s.pact) keep(w, s);
    else sign(w, s);
    // Nobody goes near, nobody speaks to it, and one day it has forgotten how to answer.
    if (!s.pact && w.pop[s.cell] < 0.1 && chance(w, 0.01)) {
      s.gone = w.year;
      s.how = 'Nobody came by for so long that it went back to sleep';
      note(s.log, [w.year, s.how], 16);
    }
  }
}
