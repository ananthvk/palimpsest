// Cities that are not on the ground. A rich realm that can make stone walk may ask it to float, where the lines of mana
// run strong. People who dig, or who are tired of being raided, go down instead. Where there is no mana there are still
// tall trees, patient animals, deep ice and, much later, the floor of the sea.
//
// Such a city is an ordinary city with a note on it (`City.high`), so that war, trade and faith treat it as they treat any
// other. It keeps standing on a province: the one under its shadow, or the one above its roof. Earth has none of this.
import { C, P, V, ev, fresh, index, know, scar } from './core';
import { addCulture, traitsFor } from './create';
import { clamp, sq } from './dmath';
import { lair } from './beasts';
import { B, R } from './kinds';
import { disk } from './land';
import { daughter } from './language';
import type { Folk } from './life';
import { bend } from './naming';
import { blank, moveCapital, secede, take } from './realm';
import { chance, gauss, hash, pick, wpick } from './rng';
import { abandon } from './soil';
import { TECHS, TK, eraOf, has } from './tech';
import type { City, Polity, World } from './types';

export type HighKind = 'air' | 'under' | 'back' | 'tree' | 'ice' | 'sea';
export type Reason =
  'glory' | 'craft' | 'raids' | 'plague' | 'monster' | 'winter' | 'herd' | 'cold' | 'crowd';
export interface High {
  kind: HighKind;
  /** When it began, from which cell, and why. */ y: number;
  from: number;
  why: Reason;
  /** Who held it last year. */ own: number;
  /** How close it is to failing, 0 to 1. */ need: number;
  warned?: boolean;
  /** Levels dug, for halls under the ground. */ deep: number;
  /** The beast or the tree that carries it. */ by?: string;
  /** Last year it moved. */ moved?: number;
  /** The year it became a realm of its own. */ free?: number;
  /** What woke below. */ woke?: number;
  /** Doors closed since this year, and who is inside: thousands, people, faith, and what they still know. */ shut?: number;
  inside?: { n: number; cul: number; rel: number; k0: number; k1: number };
  /** The year it opened again, and how long it had been. */ back?: [number, number];
  /** The year it stopped being such a city, and how. */ to?: number;
  end?: 'fell' | 'landed' | 'left' | 'melted' | 'flooded' | 'silent';
}

/** The numbers that steer these cities, in one place. `often` is a dial: 0 for none, 1 for normal, 3 for many. */
export const HEIGHTS = {
  often: 1,
  /** Chance each year that anyone thinks of it. */ look: 0.17,
  /** How many of each kind there can be at once. */ most: {
    air: 4,
    under: 7,
    back: 2,
    tree: 4,
    ice: 3,
    sea: 3,
  },
  /** Mana needed to rise, and to stay up. */ rise: 0.42,
  stay: 0.24,
  /** How tall a tree must grow, and how large and calm a beast, to carry a town. */ tree: 28,
  beast: 5,
  calm: 0.35,
  /** How much harder each is to take. */ guard: {
    air: 3,
    under: 2.3,
    back: 1.2,
    tree: 1.4,
    ice: 1.6,
    sea: 2.6,
  },
  /** Years a closed city waits at least before anyone tries the door. */ closed: 170,
};
const often = (w: World) => {
  const make = (w.cfg as { make?: { heights?: number } }).make;
  return make?.heights ?? HEIGHTS.often;
};
const an = (word: string) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
/** What stands at a place, if it is one of these cities and still is. */
export const highOf = (c: City | undefined): High | null => (c?.high && !c.high.to ? c.high : null);
/** How much a city's place helps its defenders. Always 1 on the ground. */
export function shelter(w: World, cell: number): number {
  const h = w.city[cell] ? highOf(w.cities[w.city[cell]]) : null;
  return h ? HEIGHTS.guard[h.kind] : 1;
}

export function heights(w: World) {
  if (!w.cfg.nature) return;
  const rate = often(w);
  if (rate > 0 && w.year > 150 && chance(w, HEIGHTS.look * rate)) consider(w);
  for (const id of [...(w.heights ?? [])]) {
    const c = w.cities[id];
    const h = c.high!;
    if (h.to) continue;
    if (h.shut) {
      closed(w, c, h);
      continue;
    }
    if (c.dead) {
      finish(w, h, 'left');
      continue;
    }
    changeHands(w, c, h);
    YEAR[h.kind](w, c, h);
  }
  if (w.heights) w.heights = w.heights.filter(id => !w.cities[id].high!.to);
}
function finish(w: World, h: High, how: High['end']) {
  h.to = w.year;
  h.end = how;
}

// ---------------------------------------------------------------- how they begin

/** Some kinds of people are made for it. Other files may add these traits to a kind of people. */
function gift(w: World, i: number, what: 'digs' | 'flies'): boolean {
  const folk = w.m.nat!.folk[w.cultures[w.cul[i]].kind ?? 0] as
    (Folk & { digs?: number; flies?: number }) | undefined;
  if (!folk) return false;
  return !!folk[what] || (what === 'digs' && folk.fit[0] === B.Mountain);
}
/** What the people of a town are afraid of just now. */
function fear(w: World, c: City): Reason | '' {
  if (w.late.winter && w.year - w.late.winter < 45) return 'winter';
  const s = c.scars?.[c.scars.length - 1];
  if (s && w.year - s[0] < 25 && /took|burned|war|sack/.test(s[2])) return 'raids';
  if (w.plag[c.cell] > 0) return 'plague';
  const m = w.m;
  const near = w.lairs?.some(
    q => !q.gone && q.raids > 1 && sq(m.sx[q.cell] - m.sx[c.cell]) + sq(m.sy[q.cell] - m.sy[c.cell]) < 50,
  );
  return near ? 'monster' : '';
}
const rocky = (w: World, i: number) => {
  if (w.m.biome[i] === B.Mountain) return true;
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[i * 8 + d];
    if (j >= 0 && w.m.biome[j] === B.Mountain) return true;
  }
  return false;
};
const tallest = (w: World, i: number) =>
  w.m
    .nat!.plants.filter(
      p =>
        (p.form === 'tree' || p.form === 'fir') &&
        p.height >= HEIGHTS.tree &&
        p.biomes.includes(w.m.biome[i]),
    )
    .sort((a, b) => b.height - a.height)[0];
const carrier = (w: World) =>
  w.m
    .nat!.beasts.filter(
      b =>
        !b.died &&
        !b.sea &&
        !b.monster &&
        b.folk === undefined &&
        b.size >= HEIGHTS.beast &&
        b.tame >= HEIGHTS.calm,
    )
    .sort((a, b) => b.size - a.size)[0];
const canFloat = (w: World, i: number) => know(w, i, TK.golem) || know(w, i, TK.gates);

interface Plan {
  kind: HighKind;
  why: Reason;
  odds: number;
  by?: string;
}
/** Everything a town could reasonably do instead of staying where it is. */
function plans(w: World, c: City): Plan[] {
  const i = c.cell;
  const m = w.m;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const era = eraOf(w.k0[i], w.k1[i]);
  const mana = m.mana?.[i] ?? 0;
  const rich = !!p && p.gold > Math.max(50, p.income * 9) && p.legit > 0.5 && !p.over;
  const scared = fear(w, c);
  const o: Plan[] = [];
  if (mana > HEIGHTS.rise && canFloat(w, i) && rich && c.pop > 18) {
    o.push({ kind: 'air', why: 'glory', odds: gift(w, i, 'flies') ? 0.9 : 0.5 });
  }
  if (know(w, i, TK.masonry) && c.pop > 3) {
    const rock = rocky(w, i);
    if (scared) o.push({ kind: 'under', why: scared, odds: rock ? 0.5 : 0.1 });
    else if (rock && gift(w, i, 'digs')) o.push({ kind: 'under', why: 'craft', odds: 0.4 });
  }
  const tree = tallest(w, i);
  if (tree && era < 6 && c.pop > 2 && c.pop < 60) {
    o.push({
      kind: 'tree',
      why: scared || 'craft',
      odds: scared ? 0.3 : 0.05,
      by: tree.name.replace(/ tree$/, '').toLowerCase(),
    });
  }
  const beast = carrier(w);
  const open = [B.Steppe, B.Grass, B.Savanna].includes(m.biome[i]);
  if (beast && open && know(w, i, TK.herding) && era < 6 && c.pop < 25 && p?.cap !== i) {
    o.push({
      kind: 'back',
      why: 'herd',
      odds: p?.gov === 'horde' ? 0.5 : 0.12,
      by: beast.name.toLowerCase(),
    });
  }
  if ((m.biome[i] === B.Ice || m.biome[i] === B.Tundra) && era > 0 && c.pop > 1.2 && w.warm < 0.01) {
    o.push({ kind: 'ice', why: scared || 'cold', odds: m.biome[i] === B.Ice ? 0.4 : 0.12 });
  }
  if (m.coast[i] && ((era >= 7 && c.pop > 45) || (mana > 0.3 && canFloat(w, i) && rich && c.pop > 25))) {
    o.push({ kind: 'sea', why: 'crowd', odds: 0.3 });
  }
  return o;
}
function consider(w: World) {
  const live = w.cities.filter(c => c && !c.dead && (!c.high || c.high.to));
  if (live.length < 8) return;
  const count = (k: HighKind) => (w.heights ?? []).filter(id => w.cities[id].high!.kind === k).length;
  for (let k = 0; k < 3; k++) {
    const c = pick(w, live);
    const o = plans(w, c).filter(q => count(q.kind) < HEIGHTS.most[q.kind] * Math.max(1, often(w)));
    const q = wpick(w, o, x => x.odds);
    if (q && chance(w, q.odds)) {
      begin(w, c, q);
      return;
    }
  }
}
function begin(w: World, c: City, q: Plan) {
  const i = c.cell;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  c.high = { kind: q.kind, y: w.year, from: i, why: q.why, own: w.own[i], need: 0, deep: 1, by: q.by };
  (w.heights ??= []).push(c.id);
  const key = `high-${q.kind}`;
  const first = !w.firsts[key];
  w.firsts[key] ||= w.year;
  if (q.kind === 'air' && p) {
    p.gold *= 0.45;
    p.legit = clamp(p.legit + 0.12);
    p.ruler.deeds.push(`raised ${c.name} into the sky`);
  }
  if (q.kind === 'under') w.unrest[i] *= 0.4;
  const level = q.kind === 'air' ? (first ? 3 : 2) : first ? 2 : 1;
  ev(w, 'city', level, fresh(w, BEGIN[q.kind](w, c, q, p)), i);
}
const FLED: Partial<Record<Reason, string>> = {
  raids: 'after the last sack',
  plague: 'to get away from the plague',
  monster: 'where the thing in the hills cannot follow',
  winter: 'out of the long winter',
};
const BEGIN: Record<HighKind, (w: World, c: City, q: Plan, p: Polity | null) => string[]> = {
  air: (_w, c, _q, p) => [
    `${p!.ruler.name} of ${P(p!)} asks the ground under ${V(c)} to let go, and it does. The whole city rises by noon, and the wells come up with it`,
    `Mages walk circles around ${V(c)} for years, and people stop asking why. Then it leaves the ground, slowly, with the washing still out. ${P(p!)} has a city in the sky`,
    `${V(c)} is lifted off the hill it was built on. ${P(p!)} calls it a triumph, and the farmers below ask who will pay for the shade`,
    `The streets of ${V(c)} shake once and go quiet. When people reach the wall there are birds underneath them. ${P(p!)} has raised it on the line of mana it was built on`,
  ],
  under: (_w, c, q) =>
    q.why === 'craft'
      ? [
          `Miners of ${V(c)} stop coming home at night and then send for their furniture. The city is moving into the mountain`,
          `${V(c)} runs out of flat ground and starts on the inside. The first hall is larger than the old market, and the mason will not stop mentioning it`,
          `In ${V(c)} a cellar is joined to a cellar until nobody can say where the city ends. The best addresses are now the lowest`,
        ]
      : [
          `The people of ${V(c)} go down into the rock ${FLED[q.why]}, and take the bells with them. They say it is only for a while`,
          `${V(c)} digs. By spring there are halls under the halls, and doors that shut from the inside. They went down ${FLED[q.why]}`,
          `Families in ${V(c)} dig out their cellars ${FLED[q.why]}, and then knock through to the neighbours. There is a second city now, under the first`,
        ],
  tree: (_w, c, q) => [
    `${V(c)} moves up into the ${q.by} trees, one platform at a time${FLED[q.why] ? `, ${FLED[q.why]}` : ''}. The old ones are carried up in baskets and complain about the view`,
    `Someone in ${V(c)} builds a house in a ${q.by} tree for a bet. Before long the whole town is up there${FLED[q.why] ? `, ${FLED[q.why]}` : ', and the bet is forgotten'}`,
    `Rope by rope, ${V(c)} leaves the forest floor. Each ${q.by} carries a street${FLED[q.why] ? `. They climbed ${FLED[q.why]}` : ''}`,
    `The carpenters of ${V(c)} build a bridge between two ${q.by} trees, and nobody sees a reason to come down again`,
  ],
  back: (_w, c, q) => [
    `The people of ${V(c)} tie their houses to the backs of the ${q.by} herd, and the town walks off to better grass`,
    `${V(c)} has a new kind of wall: it breathes. The town now lives on the backs of ${an(q.by ?? 'beast')} herd, and goes where the herd goes`,
    `The ${q.by} herd leaves ${V(c)} in spring, as it does every year. This time the town goes along, roofs and all`,
  ],
  ice: (_w, c) => [
    `${V(c)} runs out of wood and starts cutting houses out of the ice. They turn out to be warmer`,
    `Masons in ${V(c)} carve a hall into the ice, for storing fish. By midwinter the council is meeting in it, and does not move out`,
    `The city of ${V(c)} goes into the ice, a street at a time. At noon the light in there is blue and nobody whispers`,
  ],
  sea: (_w, c) => [
    `${V(c)} has no room left on land, so it builds downward from the harbour. The first street on the sea floor has lamps, benches and no weather`,
    `Glass domes are lowered off ${V(c)}, and people move in before the paint is dry. It was never going to be dry`,
    `The harbour of ${V(c)} grows a second city on the sea floor. Fish look in at the windows, and the rents are lower`,
  ],
};

// ---------------------------------------------------------------- how they are held and lost

const HANG: Record<HighKind, (c: City, o: Polity) => string[]> = {
  air: (c, o) => [
    `${V(c)} is still in the sky, but it flies the flag of ${P(o)} now`,
    `${P(o)} takes ${V(c)} without climbing. They held the ropes and the bread, and waited`,
  ],
  under: (c, o) => [
    `Soldiers of ${P(o)} hold every door of ${V(c)}. Fighting goes on in the lower halls for a year after the peace`,
    `${P(o)} takes ${V(c)} hall by hall, with a lamp in one hand. The maps they were sold are all wrong`,
    `The upper doors of ${V(c)} open to ${P(o)}. The lower ones open too, once somebody finds them`,
    `${P(o)} now rules ${V(c)}, or at least the part of it that has been found`,
  ],
  tree: (c, o) => [
    `${P(o)} takes ${V(c)}. Nobody had thought to defend the ladders from above`,
    `${P(o)} takes ${V(c)}, and the new governor is carried up in a basket with his eyes shut`,
  ],
  back: (c, o) => [`${P(o)} takes ${V(c)} by leading the first animal away. The rest of the town follows it`],
  ice: (c, o) => [
    `${P(o)} takes ${V(c)}, and the new governor asks for a fire to be lit. He is told why not`,
  ],
  sea: (c, o) => [`${P(o)} takes ${V(c)} by standing next to the air pumps`],
};
function changeHands(w: World, c: City, h: High) {
  const now = w.own[c.cell];
  const was = h.own;
  h.own = now;
  if (now === was || !now || !was) return;
  const o = w.pol[now];
  if (o.born >= w.year - 1 || o.cul === w.pol[was]?.cul) return;
  ev(w, 'war', c.pop > 60 && h.kind === 'air' ? 2 : 1, fresh(w, HANG[h.kind](c, o)), c.cell);
}

type Yearly = (w: World, c: City, h: High) => void;
const YEAR: Record<HighKind, Yearly> = {
  air: aloft,
  under: below,
  tree: inTrees,
  back: onBacks,
  ice: inIce,
  sea: underSea,
};
const realmAt = (w: World, c: City): Polity | null => (w.own[c.cell] ? w.pol[w.own[c.cell]] : null);

/** It sells what only it can reach, eats mana, and comes down when either the knowledge or the mana is gone. */
function aloft(w: World, c: City, h: High) {
  const i = c.cell;
  const p = realmAt(w, c);
  const skilled = canFloat(w, i);
  const fed = (w.m.mana?.[i] ?? 0) > HEIGHTS.stay;
  const paid = !!p && p.gold > 0;
  c.trade += 0.035 * Math.sqrt(c.pop);
  if (p) p.gold -= p.income * 0.08;
  h.need = clamp(
    h.need +
      (skilled ? 0 : 0.05) +
      (fed ? 0 : 0.03) +
      (paid ? 0 : 0.03) -
      (skilled && fed && paid ? 0.04 : 0),
  );
  if (h.need > 0.5 && !h.warned) {
    h.warned = true;
    ev(
      w,
      'city',
      1,
      fresh(w, [
        `${V(c)} hangs lower this year. ${skilled ? 'There is not enough money to keep the mages awake' : 'Nobody alive quite knows how it was done'}`,
        `People under ${V(c)} can hear conversations now. It used to be too high for that`,
      ]),
      i,
    );
  }
  if (h.need < 0.2) h.warned = false;
  if (h.need >= 1) {
    if (skilled && chance(w, 0.65)) land(w, c, h);
    else fall(w, c, h);
    return;
  }
  if (w.year - (h.moved ?? h.y) > 9 && chance(w, 0.09)) {
    drift(w, c, h, (j: number) => (w.m.mana?.[j] ?? 0) * 2);
  }
  if (p && p.cap !== i && !h.free && p.cells > 6 && c.pop > 14) {
    const anger = 0.0016 + Math.max(0, w.unrest[i] - 0.25) * 0.05 + Math.max(0, 0.5 - p.legit) * 0.02;
    if (chance(w, anger)) cutLoose(w, c, h, p);
  }
}
/** Moves one province over, to where the pull is strongest, without leaving its own realm or landing on another town. */
function drift(w: World, c: City, h: High, pull: (cell: number) => number): boolean {
  const m = w.m;
  const i = c.cell;
  let to = -1;
  let best = -9;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j < 0 || !m.land[j] || w.city[j] || w.occ[j] || (w.own[j] && w.own[j] !== w.own[i])) continue;
    const s = pull(j) + (hash(c.id, j, Math.floor(w.year / 60)) % 100) / 90;
    if (s > best) {
      best = s;
      to = j;
    }
  }
  if (to < 0) return false;
  const p = realmAt(w, c);
  if (p && !w.own[to]) take(w, p, to, i);
  w.city[i] = 0;
  w.city[to] = c.id;
  c.cell = to;
  h.moved = w.year;
  if (p && p.cap === i) {
    p.cap = to;
    w.dist[to] = 0;
  }
  return true;
}
function cutLoose(w: World, c: City, h: High, p: Polity) {
  const g = shadow(w, c, p);
  if (!g.length || g.includes(p.cap)) return;
  h.free = w.year;
  const n = secede(w, p, g, c.cell, `The city of ${c.name} stopped answering from the sky`);
  index(w);
  ev(
    w,
    'state',
    2,
    fresh(w, [
      `${V(c)} pulls up its ropes, and the tax collector of ${P(p)} is left standing in a field. It is ${P(n)} now`,
      `A note is dropped from ${V(c)}. It says that ${P(n)} wishes ${P(p)} well, and that the baskets will not be coming down`,
    ]),
    c.cell,
  );
}
/** The provinces under and around a city that belong to its realm. */
function shadow(w: World, c: City, p: Polity | null): number[] {
  const g: number[] = [];
  disk(w, c.cell, 2.3, j => {
    if (w.own[j] === (p?.id ?? 0) && (j === c.cell || !w.city[j]) && !w.occ[j]) g.push(j);
  });
  return g;
}
function land(w: World, c: City, h: High) {
  finish(w, h, 'landed');
  c.pop *= 0.9;
  ev(
    w,
    'city',
    2,
    fresh(w, [
      `${V(c)} comes down after ${w.year - h.y} years in the sky, so gently that some people sleep through it. The money had run out`,
      `The last of the treasury goes on bringing ${V(c)} down slowly. After ${w.year - h.y} years its children learn what mud is`,
    ]),
    c.cell,
  );
}
function fall(w: World, c: City, h: High) {
  const i = c.cell;
  const p = realmAt(w, c);
  const rest = p && p.cap === i ? [...w.m.landCells].filter(j => w.own[j] === p.id && j !== i) : null;
  if (rest && !rest.length) {
    land(w, c, h);
    return;
  }
  finish(w, h, 'fell');
  scar(w, c, 1, 'when it fell out of the sky');
  const dead = c.pop * 0.85;
  disk(w, i, 2.6, (j, f) => {
    const lost = w.pop[j] * 0.7 * f;
    w.pop[j] -= lost;
    w.stats.dead += lost;
    w.dev[j] *= 1 - 0.8 * f;
    w.boon[j] *= 1 - 0.5 * f;
  });
  w.stats.dead += dead;
  const years = w.year - h.y;
  const lost = !canFloat(w, i);
  c.pop = 0;
  abandon(
    w,
    c,
    fresh(w, [
      `${V(c)} falls. It had been in the sky for ${years} years, and ${lost ? 'no one was left who knew how to hold it there' : 'there was no more mana under it to hold it there'}`,
      `Shepherds see ${V(c)} lean, and then there is no ${V(c)}. The ground shakes for a day's walk around. It had flown for ${years} years`,
      `After ${years} years the sky over that valley is empty. ${V(c)} is at the bottom of a hole it made itself`,
    ]),
    w.firsts['high-fell'] ? 2 : 3,
  );
  w.firsts['high-fell'] ||= w.year;
  if (p) {
    p.legit = clamp(p.legit - 0.3, 0.02, 1);
    if (rest) moveCapital(w, p, Int32Array.from(rest));
  }
}

const ORES = [R.Gold, R.Silver, R.Iron, R.Copper, R.Gems];
/** Safe, slow and curious. It finds metal, wakes what was asleep, and may shut its doors on a bad century. */
function below(w: World, c: City, h: High) {
  const i = c.cell;
  const p = realmAt(w, c);
  c.pop *= 0.997;
  const last = c.scars?.[c.scars.length - 1];
  if (last && last[0] === w.year && last[2] === 'in the last war') {
    c.pop *= 5;
    ev(
      w,
      'city',
      2,
      `In the halls under ${V(c)} the last war is a noise and some dust. Most of the city is still alive in the morning`,
      i,
    );
  }
  if (h.deep < 6 && chance(w, 0.007 * (gift(w, i, 'digs') ? 1.8 : 1) * Math.min(1.5, 0.4 + c.pop / 30))) {
    h.deep++;
    strike(w, c, h, p);
  }
  if (!fear(w, c) || h.deep < 2 || p?.cap === i || c.pop < 1.5 || !chance(w, 0.05)) return;
  close(w, c, h);
}
function strike(w: World, c: City, h: High, p: Polity | null) {
  const i = c.cell;
  if (w.m.nat!.mana && h.deep > 3 && !h.woke && chance(w, 0.4)) {
    const q = lair(w, i);
    if (q) {
      h.woke = w.year;
      w.out.pop();
      c.pop *= 0.7;
      const x = w.m.nat!.beasts[q.beast].name;
      ev(
        w,
        'nature',
        2,
        fresh(w, [
          `Diggers under ${V(c)} break into a cave that was already lived in. The ${x} in it is called ${q.name}, and it is awake now`,
          `The lowest hall of ${V(c)} is closed, and the stairs are filled in with stone. ${q.name}, ${an(x)}, had been asleep down there`,
        ]),
        i,
      );
      return;
    }
  }
  if (chance(w, 0.18)) {
    c.pop *= 0.8;
    scar(w, c, 0.25, 'when water broke into the lower halls');
    ev(
      w,
      'city',
      1,
      fresh(w, [
        `Water breaks into the lower halls of ${V(c)}. They dig higher, and keep the lake for its fish`,
        `The lowest stairs of ${V(c)} go down into black water now. Children are told not to count the steps`,
      ]),
      i,
    );
    return;
  }
  const ore = (w.m.nat!.goods[pick(w, ORES)] ?? 'silver').toLowerCase();
  if (p) p.gold += 8 + p.income * 5;
  c.trade += 2 + Math.sqrt(c.pop);
  ev(
    w,
    'city',
    1,
    fresh(w, [
      `${V(c)} digs a deeper hall and finds ${ore} in the wall. The hall is wider than planned`,
      `A new shaft under ${V(c)} runs into ${ore}. Nobody sleeps in that shaft, but nobody leaves it either`,
      `They wanted more bedrooms in ${V(c)}, and got a vein of ${ore}`,
      `Children in the lowest hall of ${V(c)} bring home a shiny stone. It is ${ore}, and they are asked to remember exactly where`,
      `${V(c)} has ${ore} now. The masons had been tapping that wall for years and saying nothing`,
    ]),
    i,
  );
}
/** To the world above, a city that shuts its doors is a dead city. */
function close(w: World, c: City, h: High) {
  const i = c.cell;
  h.shut = w.year;
  h.inside = { n: c.pop, cul: w.cul[i], rel: w.rel[i], k0: w.k0[i], k1: w.k1[i] };
  const why = fear(w, c);
  c.dead = w.year;
  w.city[i] = 0;
  ev(
    w,
    'city',
    c.pop > 12 ? 2 : 1,
    fresh(w, [
      `The doors of ${V(c)} close ${FLED[why as Reason] ?? ''}, from the inside. Nobody answers the knocking`,
      `${V(c)} seals its last gate, and grass begins to grow on the road there. If anyone is alive below, they do not say so`,
    ]).replace(/ ,/, ','),
    i,
  );
}
function closed(w: World, c: City, h: High) {
  const q = h.inside!;
  const room = 3 + h.deep * 5;
  q.n += q.n * 0.012 * (1 - q.n / room);
  const years = w.year - h.shut!;
  if (years > 60 && chance(w, 0.0008)) {
    // No one above will ever know which year it was.
    finish(w, h, 'silent');
    h.shut = undefined;
    w.ruin[c.cell] = 1;
    return;
  }
  if (years > HEIGHTS.closed && chance(w, 0.007)) reopen(w, c, h, years);
}
/** Centuries later somebody opens the door. They have their own words for everything, and may know things we lost. */
function reopen(w: World, c: City, h: High, years: number) {
  let at = -1;
  disk(w, c.cell, 2, (j, f) => {
    if (!w.city[j] && (at < 0 || f > 0.99)) at = j;
  });
  if (at < 0) return;
  const q = h.inside!;
  const old = w.cultures[q.cul];
  let tongue = old.lang;
  for (let k = 0; k < 2; k++) {
    w.langs.push(daughter(w, w.langs[tongue], w.langs.length, w.year));
    tongue = w.langs.length - 1;
  }
  const base = old.tr.map(t => clamp(t + gauss(w) * 0.15, 0.05, 0.95));
  const cu = addCulture(w, {
    lang: tongue,
    home: at,
    parents: [old.id],
    how: `Came up out of ${c.name} after ${years} years below`,
    tr: traitsFor(w, at, base),
    descent: old.descent,
  });
  const news = TECHS.filter(t => !t.off && has(q.k0, q.k1, t.id) && !know(w, at, t.id)).map(t =>
    t.name.toLowerCase(),
  );
  const before = c.name;
  c.past.push({ name: before, y: w.year });
  c.name = bend(w.langs, tongue, before);
  c.lang = tongue;
  c.gloss = '';
  c.dead = 0;
  c.cell = at;
  c.pop = q.n;
  h.shut = undefined;
  h.back = [w.year, years];
  w.city[at] = c.id;
  const p = w.own[at] ? w.pol[w.own[at]] : null;
  const cells = shadow(w, c, p);
  for (const j of cells) {
    w.cul[j] = cu.id;
    w.cul2[j] = 0;
    w.mix[j] = 0;
    w.rel[j] = q.rel;
    w.k0[j] |= q.k0;
    w.k1[j] |= q.k1;
    w.pop[j] += (q.n * 0.7) / cells.length;
  }
  let realm: Polity | null = null;
  if (p && !cells.includes(p.cap)) {
    realm = secede(w, p, cells, at, `Came up out of the ground after ${years} years`);
  } else if (!p) {
    realm = blank(
      w,
      cu.id,
      q.rel,
      at,
      'city-state',
      c.name,
      0,
      `Came up out of the ground after ${years} years`,
    );
    w.dist[at] = 0;
    for (const j of cells) take(w, realm, j, j === at ? undefined : at);
  }
  h.own = w.own[at];
  index(w);
  const first = !w.firsts['high-back'];
  w.firsts['high-back'] ||= w.year;
  const extra = news.length
    ? `. They still know ${news
        .slice(0, 3)
        .join(', ')
        .replace(/, ([^,]*)$/, ' and $1')}`
    : '';
  const tail = realm ? `. ${P(realm)} is theirs` : '';
  ev(
    w,
    'culture',
    first ? 3 : 2,
    fresh(w, [
      `A door opens in a hillside, ${years} years after ${before} was given up for dead. The people who come out shade their eyes and speak a tongue no one knows. They call themselves the ${C(cu)}, and their city ${V(c)}${extra}${tail}`,
      `Shepherds hear hammering under the grass. Then ${before} opens its doors, ${years} years late. Its people are the ${C(cu)} now, very pale, and they ask who won${extra}${tail}`,
      `${before} was only a story. Now ${V(c)} stands open, after ${years} years, and the ${C(cu)} come up out of it with lamps in broad daylight${extra}${tail}`,
    ]),
    at,
  );
}

function inTrees(w: World, c: City, h: High) {
  const i = c.cell;
  c.trade += 0.008 * Math.sqrt(c.pop);
  const burnt = c.scars?.findLast(s => /trees/.test(s[2]));
  if (w.occ[i] && !(burnt && w.year - burnt[0] < 90) && chance(w, 0.04)) {
    c.pop *= 0.67;
    scar(w, c, 0.33, 'when the trees were set on fire');
    ev(
      w,
      'war',
      1,
      `The army under ${V(c)} gets tired of looking up and lights a fire. A third of the city burns before anyone finds enough water`,
      i,
    );
  }
  if ((know(w, i, TK.steam) && chance(w, 0.03)) || w.pop[i] < 0.8) {
    finish(w, h, 'left');
    ev(
      w,
      'city',
      1,
      fresh(w, [
        `The last families climb down from the ${h.by} trees of ${V(c)}. There is a railway to catch`,
        `${V(c)} moves to the ground after ${w.year - h.y} years in the trees. Children fall over, having never walked on anything that keeps still`,
      ]).replace(
        'There is a railway to catch',
        know(w, i, TK.railways) ? 'There is a railway to catch' : 'There is work on the ground',
      ),
      i,
    );
  }
}
const GRASS: Partial<Record<number, number>> = {
  [B.Steppe]: 1,
  [B.Grass]: 1,
  [B.Savanna]: 1,
  [B.Tundra]: 0.3,
};
function onBacks(w: World, c: City, h: High) {
  const i = c.cell;
  if (w.year - (h.moved ?? h.y) > 6 && chance(w, 0.16)) {
    const m = w.m;
    if (drift(w, c, h, j => (GRASS[m.biome[j]] ?? -2) + w.boon[j] - 0.02 * w.pop[j]) && chance(w, 0.12)) {
      ev(
        w,
        'city',
        0,
        fresh(w, [
          `${V(c)} moves on to fresh grass. Visitors arrive to find a warm fireplace and no town`,
          `${V(c)} walks through the night and wakes up somewhere else`,
        ]),
        c.cell,
      );
    }
  }
  if (know(w, i, TK.railways) || c.pop > 45) {
    finish(w, h, 'left');
    ev(
      w,
      'city',
      1,
      `${V(c)} has grown ${c.pop > 45 ? 'too heavy for the herd' : 'tired of walking'}. After ${w.year - h.y} years with the ${h.by} herd it sits down where it is and builds a wall`,
      i,
    );
  }
}
/** Ice keeps a city as long as the world stays cold. */
function inIce(w: World, c: City, h: High) {
  c.pop *= 1.004;
  h.need = clamp(h.need + (w.warm > 0.035 ? 0.05 : -0.02));
  if (h.need < 1) return;
  finish(w, h, 'melted');
  c.pop *= 0.6;
  scar(w, c, 0.5, 'when the ice melted');
  ev(
    w,
    'city',
    2,
    fresh(w, [
      `The halls of ${V(c)} have been dripping for years. This summer the ceiling comes down, and those who listened to the drips are already outside`,
      `${V(c)} melts. It had stood in the ice for ${w.year - h.y} years, through every winter, and one warm century ended it`,
    ]).replace('one warm century', 'a run of warm years'),
    c.cell,
  );
}
function underSea(w: World, c: City, h: High) {
  const i = c.cell;
  c.trade += 0.02 * Math.sqrt(c.pop);
  c.pop *= 1.002;
  const works = know(w, i, TK.electric) || canFloat(w, i);
  h.need = clamp(h.need + (works ? -0.05 : 0.08));
  if (h.need < 1) return;
  finish(w, h, 'flooded');
  w.stats.dead += c.pop * 0.35;
  c.pop *= 0.65;
  scar(w, c, 0.6, 'when the sea came in');
  ev(
    w,
    'city',
    2,
    fresh(w, [
      `The last person who understood the pumps of ${V(c)} dies in bed. The sea comes in a week later. On calm days the domes can still be seen from a boat`,
      `One lamp after another goes out under the water off ${V(c)}. Those who got up in time live on the shore again`,
    ]),
    i,
  );
}
/** Used by tests and by tools that want to see one at once. Returns false if the place will not carry it. */
export function raise(w: World, c: City, kind: HighKind): boolean {
  const why: Record<HighKind, Reason> = {
    air: 'glory',
    under: 'craft',
    tree: 'craft',
    back: 'herd',
    ice: 'cold',
    sea: 'crowd',
  };
  if (!w.cfg.nature || c.dead || highOf(c) || !w.own[c.cell]) return false;
  const by =
    kind === 'tree'
      ? tallest(w, c.cell)?.name.toLowerCase()
      : kind === 'back'
        ? carrier(w)?.name.toLowerCase()
        : undefined;
  if ((kind === 'tree' || kind === 'back') && !by) return false;
  begin(w, c, { kind, why: why[kind], odds: 1, by });
  return true;
}
